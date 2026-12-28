import { NextResponse } from "next/server";

export interface ExternalSearchResult {
  id: string;
  kind: "youtube" | "web";
  title: string;
  subtitle: string;
  snippet?: string;
  embedUrl: string;
  externalUrl: string;
  thumbnail?: string;
  sourceLabel: string;
}

interface SearchPayload {
  youtube: ExternalSearchResult[];
  web: ExternalSearchResult[];
  blocked?: boolean;
  reason?: string;
  mode: {
    youtube: "api" | "keyless";
    web: "api" | "keyless";
  };
}

const NON_EDU_TERMS_RE =
  /\b(porn|xxx|nsfw|hentai|onlyfans|sex\s+video|gambling|casino|betting|dream11|mpl|full\s+movie|movie\s+trailer|official\s+music\s+video|song\s+lyrics|item\s+song|bhojpuri|tiktok|reels\s+compilation|bgmi|free\s+fire|pubg\s+gameplay|gta\s+5|valorant\s+montage|ipl\s+highlights|cricket\s+live\s+score|cooking|recipe|makeup|fashion|horoscope|astrology|celebrity|bollywood|hollywood|dating|weight\s+loss|neet\s+biology|upsc\s+history|accountancy)\b/i;

const TECH_ENG_QUERY_RE =
  /\b(eng|engineering|tech|technology|code|coding|program|programming|software|hardware|computer|cs|cse|it|ece|eee|ee|me|ce|che|aiml|ai|ml|dl|dsa|algo|algorithm|data\s+structure|dbms|os|operating\s+system|network|cn|coa|compiler|flat|toc|oops|system\s+design|backend|frontend|fullstack|web|app|api|rest|graphql|sql|nosql|mongo|postgres|redis|docker|kubernetes|k8s|linux|git|github|pr|cloud|aws|gcp|azure|devops|cyber|security|python|java|javascript|typescript|react|next|node|cpp|c\+\+|rust|go|golang|math|calculus|algebra|matrix|matrices|probability|statistics|physics|circuit|signal|vlsi|embedded|iot|robotics|thermodynamics|fluid|mechanics|structural|makaut|hit|gate|nptel|semester|pyq|syllabus|first\s+principle)\b/i;

function isTechOrEngResult(text: string): boolean {
  return TECH_ENG_QUERY_RE.test(text);
}

const BLOCKED_DOMAINS = new Set([
  "tiktok.com",
  "instagram.com",
  "facebook.com",
  "spotify.com",
  "imdb.com",
  "cricbuzz.com",
  "espncricinfo.com",
  "dream11.com",
]);

function isNonEducationalText(text: string): boolean {
  return NON_EDU_TERMS_RE.test(text);
}

function isBlockedDomain(rawUrl: string): boolean {
  try {
    const host = new URL(rawUrl).hostname.replace(/^www\./, "").toLowerCase();
    return BLOCKED_DOMAINS.has(host);
  } catch {
    return false;
  }
}

const CACHE_TTL_MS = 15 * 60 * 1000;
const MAX_CACHE_ENTRIES = 200;
const searchCache = new Map<string, { expiresAt: number; payload: SearchPayload }>();

function getCached(key: string): SearchPayload | null {
  const entry = searchCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    searchCache.delete(key);
    return null;
  }
  return entry.payload;
}

function setCached(key: string, payload: SearchPayload) {
  if (searchCache.size >= MAX_CACHE_ENTRIES) {
    const firstKey = searchCache.keys().next().value;
    if (firstKey) searchCache.delete(firstKey);
  }
  searchCache.set(key, { expiresAt: Date.now() + CACHE_TTL_MS, payload });
}

function buildYouTubeEmbedUrl(videoId: string): string {
  return `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&modestbranding=1&rel=0&iv_load_policy=3&playsinline=1`;
}

function buildYouTubePlaylistEmbedUrl(playlistId: string): string {
  return `https://www.youtube-nocookie.com/embed/videoseries?list=${playlistId}&modestbranding=1&rel=0`;
}

function extractYouTubeIds(rawUrl: string): { videoId?: string; playlistId?: string } | null {
  try {
    const u = new URL(rawUrl);
    const host = u.hostname.replace(/^www\./, "");
    if (host === "youtu.be") {
      const id = u.pathname.slice(1).split("/")[0];
      return id ? { videoId: id } : null;
    }
    if (host === "youtube.com" || host === "m.youtube.com") {
      const v = u.searchParams.get("v");
      if (v) return { videoId: v };
      const list = u.searchParams.get("list");
      if (list) return { playlistId: list };
      const shorts = u.pathname.match(/^\/shorts\/([^/]+)/);
      if (shorts?.[1]) return { videoId: shorts[1] };
    }
  } catch {
    // ignore invalid URL
  }
  return null;
}

function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'")
    .replace(/<[^>]+>/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

async function searchYouTubeCategory(
  query: string,
  apiKey: string,
  categoryId: "27" | "28"
): Promise<ExternalSearchResult[]> {
  const url = new URL("https://www.googleapis.com/youtube/v3/search");
  url.searchParams.set("part", "snippet");
  url.searchParams.set("type", "video");
  url.searchParams.set("videoCategoryId", categoryId);
  url.searchParams.set("safeSearch", "strict");
  url.searchParams.set("maxResults", "4");
  url.searchParams.set("q", query);
  url.searchParams.set("key", apiKey);

  const res = await fetch(url.toString(), { signal: AbortSignal.timeout(5000) });
  if (!res.ok) return [];
  const data = await res.json();
  if (!Array.isArray(data.items)) return [];

  const results: ExternalSearchResult[] = [];
  for (const item of data.items) {
    const videoId = item.id?.videoId as string | undefined;
    const title = decodeHtmlEntities((item.snippet?.title as string | undefined) ?? "");
    const channel = (item.snippet?.channelTitle as string | undefined) ?? "CampusHive Video";
    const thumb =
      (item.snippet?.thumbnails?.medium?.url as string | undefined) ??
      (item.snippet?.thumbnails?.default?.url as string | undefined);

    if (!videoId || !title || isNonEducationalText(title)) continue;
    results.push({
      id: `yt-${videoId}`,
      kind: "youtube",
      title,
      subtitle: `${channel} · ${categoryId === "27" ? "Education" : "Science & Tech"}`,
      embedUrl: buildYouTubeEmbedUrl(videoId),
      externalUrl: `https://www.youtube.com/watch?v=${videoId}`,
      thumbnail: thumb,
      sourceLabel: categoryId === "27" ? "Education" : "Science & Tech",
    });
  }
  return results;
}

async function searchYouTubeWithApi(
  query: string,
  apiKey: string
): Promise<ExternalSearchResult[]> {
  // Scope Education (27) to engineering when query isn't explicitly tech/engineering,
  // and pair with Science & Technology (28).
  const eduQuery = isTechOrEngResult(query) ? query : `${query} engineering`;
  const [edu, sciTech] = await Promise.all([
    searchYouTubeCategory(eduQuery, apiKey, "27"),
    searchYouTubeCategory(query, apiKey, "28"),
  ]);

  const merged: ExternalSearchResult[] = [];
  const seen = new Set<string>();
  const maxLen = Math.max(edu.length, sciTech.length);
  for (let i = 0; i < maxLen && merged.length < 5; i++) {
    if (edu[i] && !seen.has(edu[i].id)) {
      seen.add(edu[i].id);
      merged.push(edu[i]);
    }
    if (merged.length < 5 && sciTech[i] && !seen.has(sciTech[i].id)) {
      seen.add(sciTech[i].id);
      merged.push(sciTech[i]);
    }
  }
  return merged;
}

function extractYtInitialData(html: string): unknown | null {
  const marker = "var ytInitialData = ";
  const idx = html.indexOf(marker);
  if (idx === -1) return null;
  const start = idx + marker.length;
  const end = html.indexOf(";</script>", start);
  if (end === -1) return null;
  try {
    return JSON.parse(html.slice(start, end));
  } catch {
    return null;
  }
}

function collectYouTubeItems(node: unknown, out: ExternalSearchResult[], limit = 5) {
  if (!node || typeof node !== "object" || out.length >= limit) return;
  if (Array.isArray(node)) {
    for (const item of node) {
      if (out.length >= limit) break;
      collectYouTubeItems(item, out, limit);
    }
    return;
  }

  const obj = node as Record<string, unknown>;
  if (obj.videoRenderer && typeof obj.videoRenderer === "object") {
    const v = obj.videoRenderer as Record<string, unknown>;
    const videoId = typeof v.videoId === "string" ? v.videoId : null;
    const titleRuns = (v.title as { runs?: { text?: string }[] } | undefined)?.runs;
    const title = titleRuns?.map((r) => r.text ?? "").join("").trim();
    const channelRuns = (v.ownerText as { runs?: { text?: string }[] } | undefined)?.runs;
    const channel = channelRuns?.map((r) => r.text ?? "").join("").trim() || "Lecture";
    const duration = (v.lengthText as { simpleText?: string } | undefined)?.simpleText;
    const thumbs = (v.thumbnail as { thumbnails?: { url?: string }[] } | undefined)?.thumbnails;
    const thumb = thumbs?.[0]?.url;

    if (videoId && title && !out.some((x) => x.id === `yt-${videoId}`)) {
      out.push({
        id: `yt-${videoId}`,
        kind: "youtube",
        title,
        subtitle: duration ? `${channel} · ${duration}` : channel,
        embedUrl: buildYouTubeEmbedUrl(videoId),
        externalUrl: `https://www.youtube.com/watch?v=${videoId}`,
        thumbnail: thumb,
        sourceLabel: "Video",
      });
    }
    return;
  }

  for (const val of Object.values(obj)) {
    if (out.length >= limit) break;
    collectYouTubeItems(val, out, limit);
  }
}

async function searchYouTubeKeyless(query: string): Promise<ExternalSearchResult[]> {
  const tryYoutubeHtml = async (): Promise<ExternalSearchResult[]> => {
    const res = await fetch(
      `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`,
      {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
          "Accept-Language": "en-US,en;q=0.9",
          Cookie: "CONSENT=YES+cb.20210328-17-p0.en+FX+667",
        },
        signal: AbortSignal.timeout(3500),
      }
    );
    if (!res.ok) return [];
    const html = await res.text();
    const data = extractYtInitialData(html);
    if (!data) return [];
    const out: ExternalSearchResult[] = [];
    collectYouTubeItems(data, out, 5);
    return out;
  };

  const tryPiped = async (base: string): Promise<ExternalSearchResult[]> => {
    const pipedRes = await fetch(
      `${base}/search?q=${encodeURIComponent(query)}&filter=videos`,
      { signal: AbortSignal.timeout(3000) }
    );
    if (!pipedRes.ok) return [];
    const data = await pipedRes.json();
    if (!Array.isArray(data.items)) return [];
    const results: ExternalSearchResult[] = [];
    for (const item of data.items.slice(0, 5)) {
      const urlPath = typeof item.url === "string" ? item.url : "";
      const match = urlPath.match(/[?&]v=([^&]+)/);
      const videoId = match?.[1];
      const title = typeof item.title === "string" ? item.title : "";
      if (!videoId || !title) continue;
      results.push({
        id: `yt-${videoId}`,
        kind: "youtube",
        title,
        subtitle: typeof item.uploaderName === "string" ? item.uploaderName : "Video",
        embedUrl: buildYouTubeEmbedUrl(videoId),
        externalUrl: `https://www.youtube.com/watch?v=${videoId}`,
        thumbnail: typeof item.thumbnail === "string" ? item.thumbnail : undefined,
        sourceLabel: "Video",
      });
    }
    return results;
  };

  try {
    const firstNonEmpty = await Promise.any([
      tryYoutubeHtml().then((r) => (r.length > 0 ? r : Promise.reject())),
      tryPiped("https://pipedapi.kavin.rocks").then((r) =>
        r.length > 0 ? r : Promise.reject()
      ),
    ]);
    return firstNonEmpty;
  } catch {
    return [];
  }
}

function normalizeWebResult(
  id: string,
  title: string,
  rawUrl: string,
  snippet?: string
): ExternalSearchResult {
  const yt = extractYouTubeIds(rawUrl);
  if (yt?.videoId) {
    return {
      id: `yt-${yt.videoId}`,
      kind: "youtube",
      title: decodeHtmlEntities(title),
      subtitle: snippet ? decodeHtmlEntities(snippet) : "Video lecture",
      embedUrl: buildYouTubeEmbedUrl(yt.videoId),
      externalUrl: rawUrl,
      thumbnail: `https://i.ytimg.com/vi/${yt.videoId}/mqdefault.jpg`,
      sourceLabel: "Video",
    };
  }
  if (yt?.playlistId) {
    return {
      id: `yt-pl-${yt.playlistId}`,
      kind: "youtube",
      title: decodeHtmlEntities(title),
      subtitle: snippet ? decodeHtmlEntities(snippet) : "Video playlist",
      embedUrl: buildYouTubePlaylistEmbedUrl(yt.playlistId),
      externalUrl: rawUrl,
      sourceLabel: "Playlist",
    };
  }

  let host = "Web";
  try {
    host = new URL(rawUrl).hostname.replace(/^www\./, "");
  } catch {
    // ignore invalid URL
  }
  const cleanSnippet = snippet ? decodeHtmlEntities(snippet) : "";
  return {
    id,
    kind: "web",
    title: decodeHtmlEntities(title),
    subtitle: cleanSnippet ? `${host} · ${cleanSnippet}` : host,
    snippet: cleanSnippet,
    embedUrl: rawUrl,
    externalUrl: rawUrl,
    sourceLabel: host,
  };
}

async function searchWebWithSerper(
  query: string,
  apiKey: string
): Promise<ExternalSearchResult[]> {
  const res = await fetch("https://google.serper.dev/search", {
    method: "POST",
    headers: {
      "X-API-KEY": apiKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ q: query, num: 6 }),
    signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) return [];
  const data = await res.json();
  if (!Array.isArray(data.organic)) return [];

  return data.organic
    .slice(0, 6)
    .filter((r: { link?: string; title?: string }) => r.link && r.title)
    .map((r: { link: string; title: string; snippet?: string }, idx: number) =>
      normalizeWebResult(`web-serper-${idx}`, r.title, r.link, r.snippet)
    );
}

async function searchWebWithBrave(
  query: string,
  apiKey: string
): Promise<ExternalSearchResult[]> {
  const url = new URL("https://api.search.brave.com/res/v1/web/search");
  url.searchParams.set("q", query);
  url.searchParams.set("count", "6");
  url.searchParams.set("safesearch", "strict");

  const res = await fetch(url.toString(), {
    headers: {
      Accept: "application/json",
      "X-Subscription-Token": apiKey,
    },
    signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) return [];
  const data = await res.json();
  const items = data.web?.results;
  if (!Array.isArray(items)) return [];

  return items
    .slice(0, 6)
    .filter((r: { url?: string; title?: string }) => r.url && r.title)
    .map((r: { url: string; title: string; description?: string }, idx: number) =>
      normalizeWebResult(`web-brave-${idx}`, r.title, r.url, r.description)
    );
}

function parseDuckDuckGoHtml(html: string): ExternalSearchResult[] {
  const results: ExternalSearchResult[] = [];
  const seen = new Set<string>();
  const linkRegex =
    /<a[^>]*class="[^"]*result__a[^"]*"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
  const snippetRegex =
    /<a[^>]*class="[^"]*result__snippet[^"]*"[^>]*>([\s\S]*?)<\/a>|<div[^>]*class="[^"]*result__snippet[^"]*"[^>]*>([\s\S]*?)<\/div>/gi;

  const snippets: string[] = [];
  let sMatch: RegExpExecArray | null;
  while ((sMatch = snippetRegex.exec(html)) !== null) {
    snippets.push(decodeHtmlEntities(sMatch[1] ?? sMatch[2] ?? ""));
  }

  let match: RegExpExecArray | null;
  let idx = 0;
  while ((match = linkRegex.exec(html)) !== null && results.length < 6) {
    let rawHref = match[1];
    const title = decodeHtmlEntities(match[2]);
    if (!rawHref || !title) continue;

    if (rawHref.startsWith("//")) {
      rawHref = `https:${rawHref}`;
    }
    try {
      const parsed = new URL(rawHref, "https://duckduckgo.com");
      const uddg = parsed.searchParams.get("uddg");
      if (uddg) rawHref = uddg;
    } catch {
      // keep rawHref
    }

    if (!rawHref.startsWith("http") || seen.has(rawHref)) continue;
    seen.add(rawHref);
    results.push(normalizeWebResult(`web-ddg-${idx}`, title, rawHref, snippets[idx]));
    idx++;
  }

  return results;
}

async function searchWebKeyless(query: string): Promise<ExternalSearchResult[]> {
  const scopedQuery = isTechOrEngResult(query) ? query : `${query} engineering`;
  const [hnRes, soRes, wikiRes, ddgHtmlRes] = await Promise.allSettled([
    fetch(
      `https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(
        query
      )}&tags=story&hitsPerPage=4`,
      { signal: AbortSignal.timeout(3500) }
    ),
    fetch(
      `https://api.stackexchange.com/2.3/search/advanced?order=desc&sort=relevance&q=${encodeURIComponent(
        query
      )}&site=stackoverflow&pagesize=3`,
      { signal: AbortSignal.timeout(3500) }
    ),
    fetch(
      `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
        scopedQuery
      )}&srlimit=3&format=json`,
      {
        headers: { "User-Agent": "CampusHive/1.0 (https://campushive.in)" },
        signal: AbortSignal.timeout(3500),
      }
    ),
    fetch(`https://html.duckduckgo.com/html/?q=${encodeURIComponent(scopedQuery)}`, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
        "Accept-Language": "en-US,en;q=0.9",
      },
      signal: AbortSignal.timeout(3500),
    }),
  ]);

  const results: ExternalSearchResult[] = [];
  const seenUrls = new Set<string>();

  if (ddgHtmlRes.status === "fulfilled" && ddgHtmlRes.value.ok) {
    try {
      const html = await ddgHtmlRes.value.text();
      for (const item of parseDuckDuckGoHtml(html)) {
        if (!seenUrls.has(item.externalUrl)) {
          seenUrls.add(item.externalUrl);
          results.push(item);
        }
      }
    } catch {
      // ignore
    }
  }

  if (wikiRes.status === "fulfilled" && wikiRes.value.ok) {
    try {
      const wiki = await wikiRes.value.json();
      const items = wiki?.query?.search;
      if (Array.isArray(items)) {
        for (const item of items) {
          const title = typeof item.title === "string" ? item.title : "";
          if (!title) continue;
          const wikiUrl = `https://en.wikipedia.org/wiki/${encodeURIComponent(
            title.replace(/ /g, "_")
          )}`;
          if (seenUrls.has(wikiUrl)) continue;
          seenUrls.add(wikiUrl);
          results.push(
            normalizeWebResult(
              `web-wiki-${item.pageid ?? results.length}`,
              title,
              wikiUrl,
              typeof item.snippet === "string" ? item.snippet : "Wikipedia article"
            )
          );
        }
      }
    } catch {
      // ignore
    }
  }

  if (hnRes.status === "fulfilled" && hnRes.value.ok) {
    try {
      const hn = await hnRes.value.json();
      if (Array.isArray(hn?.hits)) {
        for (const hit of hn.hits) {
          const title = typeof hit.title === "string" ? hit.title : "";
          const link =
            typeof hit.url === "string" && hit.url
              ? hit.url
              : hit.objectID
              ? `https://news.ycombinator.com/item?id=${hit.objectID}`
              : "";
          if (!title || !link || seenUrls.has(link)) continue;
          seenUrls.add(link);
          results.push(
            normalizeWebResult(
              `web-hn-${hit.objectID ?? results.length}`,
              title,
              link,
              `${hit.points ?? 0} pts · Hacker News`
            )
          );
        }
      }
    } catch {
      // ignore
    }
  }

  if (soRes.status === "fulfilled" && soRes.value.ok) {
    try {
      const so = await soRes.value.json();
      if (Array.isArray(so?.items)) {
        for (const item of so.items) {
          const link = typeof item.link === "string" ? item.link : "";
          const title = typeof item.title === "string" ? item.title : "";
          if (!link || !title || seenUrls.has(link)) continue;
          seenUrls.add(link);
          const tags = Array.isArray(item.tags) ? item.tags.slice(0, 3).join(", ") : "";
          results.push(
            normalizeWebResult(
              `web-so-${item.question_id ?? results.length}`,
              title,
              link,
              tags ? `Stack Overflow · ${tags}` : "Stack Overflow Q&A"
            )
          );
        }
      }
    } catch {
      // ignore
    }
  }

  return results.slice(0, 6);
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") ?? "").trim();

  if (q.length < 2) {
    return NextResponse.json({
      youtube: [],
      web: [],
      mode: { youtube: "keyless", web: "keyless" },
    });
  }

  if (isNonEducationalText(q)) {
    return NextResponse.json({
      youtube: [],
      web: [],
      blocked: true,
      reason: "CampusHive Search is focused on engineering, technology, and computer science.",
      mode: { youtube: "keyless", web: "keyless" },
    });
  }

  const cacheKey = q.toLowerCase();
  const cached = getCached(cacheKey);
  if (cached) {
    return NextResponse.json(cached);
  }

  const ytKey = process.env.YOUTUBE_API_KEY?.trim();
  const serperKey = process.env.SERPER_API_KEY?.trim();
  const braveKey = process.env.BRAVE_SEARCH_API_KEY?.trim();

  const [ytRaw, webRaw] = await Promise.all([
    ytKey ? searchYouTubeWithApi(q, ytKey) : searchYouTubeKeyless(q),
    serperKey
      ? searchWebWithSerper(q, serperKey)
      : braveKey
      ? searchWebWithBrave(q, braveKey)
      : searchWebKeyless(q),
  ]);

  // Promote any YouTube URLs discovered in web results into the YouTube list,
  // and filter out blocked domains or non-educational titles.
  const youtube: ExternalSearchResult[] = [];
  const web: ExternalSearchResult[] = [];
  const seenIds = new Set<string>();

  for (const item of ytRaw) {
    if (isNonEducationalText(item.title) || seenIds.has(item.id)) continue;
    seenIds.add(item.id);
    youtube.push(item);
  }

  for (const item of webRaw) {
    if (isNonEducationalText(item.title) || isBlockedDomain(item.externalUrl)) continue;
    if (item.kind === "youtube") {
      if (!seenIds.has(item.id)) {
        seenIds.add(item.id);
        youtube.push(item);
      }
    } else {
      web.push(item);
    }
  }

  const payload: SearchPayload = {
    youtube: youtube.slice(0, 5),
    web: web.slice(0, 5),
    mode: {
      youtube: ytKey ? "api" : "keyless",
      web: serperKey || braveKey ? "api" : "keyless",
    },
  };

  setCached(cacheKey, payload);
  return NextResponse.json(payload);
}
