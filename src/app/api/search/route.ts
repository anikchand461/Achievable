import { NextResponse } from "next/server";

export interface ExternalSearchResult {
  id: string;
  kind: "youtube" | "web";
  title: string;
  subtitle: string;
  embedUrl: string;
  externalUrl: string;
  thumbnail?: string;
  sourceLabel: string;
}

interface SearchPayload {
  youtube: ExternalSearchResult[];
  web: ExternalSearchResult[];
  mode: {
    youtube: "api" | "keyless";
    web: "api" | "keyless";
  };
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

async function searchYouTubeWithApi(
  query: string,
  apiKey: string
): Promise<ExternalSearchResult[]> {
  const url = new URL("https://www.googleapis.com/youtube/v3/search");
  url.searchParams.set("part", "snippet");
  url.searchParams.set("type", "video,playlist");
  url.searchParams.set("maxResults", "5");
  url.searchParams.set("q", query);
  url.searchParams.set("key", apiKey);

  const res = await fetch(url.toString(), { signal: AbortSignal.timeout(5000) });
  if (!res.ok) return [];
  const data = await res.json();
  if (!Array.isArray(data.items)) return [];

  const results: ExternalSearchResult[] = [];
  for (const item of data.items) {
    const videoId = item.id?.videoId as string | undefined;
    const playlistId = item.id?.playlistId as string | undefined;
    const title = (item.snippet?.title as string | undefined) ?? "";
    const channel = (item.snippet?.channelTitle as string | undefined) ?? "YouTube";
    const thumb =
      (item.snippet?.thumbnails?.medium?.url as string | undefined) ??
      (item.snippet?.thumbnails?.default?.url as string | undefined);

    if (videoId && title) {
      results.push({
        id: `yt-${videoId}`,
        kind: "youtube",
        title,
        subtitle: `${channel} · Video`,
        embedUrl: `https://www.youtube.com/embed/${videoId}?autoplay=1`,
        externalUrl: `https://www.youtube.com/watch?v=${videoId}`,
        thumbnail: thumb,
        sourceLabel: "YouTube",
      });
    } else if (playlistId && title) {
      results.push({
        id: `yt-pl-${playlistId}`,
        kind: "youtube",
        title,
        subtitle: `${channel} · Playlist`,
        embedUrl: `https://www.youtube.com/embed/videoseries?list=${playlistId}`,
        externalUrl: `https://www.youtube.com/playlist?list=${playlistId}`,
        thumbnail: thumb,
        sourceLabel: "YouTube",
      });
    }
  }
  return results;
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
    const channel = channelRuns?.map((r) => r.text ?? "").join("").trim() || "YouTube";
    const duration = (v.lengthText as { simpleText?: string } | undefined)?.simpleText;
    const thumbs = (v.thumbnail as { thumbnails?: { url?: string }[] } | undefined)?.thumbnails;
    const thumb = thumbs?.[0]?.url;

    if (videoId && title && !out.some((x) => x.id === `yt-${videoId}`)) {
      out.push({
        id: `yt-${videoId}`,
        kind: "youtube",
        title,
        subtitle: duration ? `${channel} · ${duration}` : channel,
        embedUrl: `https://www.youtube.com/embed/${videoId}?autoplay=1`,
        externalUrl: `https://www.youtube.com/watch?v=${videoId}`,
        thumbnail: thumb,
        sourceLabel: "YouTube",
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
  try {
    const res = await fetch(
      `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`,
      {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
          "Accept-Language": "en-US,en;q=0.9",
        },
        signal: AbortSignal.timeout(5000),
      }
    );
    if (res.ok) {
      const html = await res.text();
      const data = extractYtInitialData(html);
      if (data) {
        const out: ExternalSearchResult[] = [];
        collectYouTubeItems(data, out, 5);
        if (out.length > 0) return out;
      }
    }
  } catch {
    // Fall through to Piped fallback
  }

  try {
    const pipedRes = await fetch(
      `https://pipedapi.kavin.rocks/search?q=${encodeURIComponent(query)}&filter=videos`,
      { signal: AbortSignal.timeout(4000) }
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
        subtitle: typeof item.uploaderName === "string" ? item.uploaderName : "YouTube",
        embedUrl: `https://www.youtube.com/embed/${videoId}?autoplay=1`,
        externalUrl: `https://www.youtube.com/watch?v=${videoId}`,
        thumbnail: typeof item.thumbnail === "string" ? item.thumbnail : undefined,
        sourceLabel: "YouTube",
      });
    }
    return results;
  } catch {
    return [];
  }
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
    body: JSON.stringify({ q: query, num: 5 }),
    signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) return [];
  const data = await res.json();
  if (!Array.isArray(data.organic)) return [];

  return data.organic
    .slice(0, 5)
    .filter((r: { link?: string; title?: string }) => r.link && r.title)
    .map((r: { link: string; title: string; snippet?: string }, idx: number) => {
      let host = "Web";
      try {
        host = new URL(r.link).hostname.replace(/^www\./, "");
      } catch {
        // ignore invalid URL
      }
      return {
        id: `web-serper-${idx}-${r.link}`,
        kind: "web" as const,
        title: r.title,
        subtitle: r.snippet ? `${host} · ${r.snippet}` : host,
        embedUrl: r.link,
        externalUrl: r.link,
        sourceLabel: host,
      };
    });
}

async function searchWebWithBrave(
  query: string,
  apiKey: string
): Promise<ExternalSearchResult[]> {
  const url = new URL("https://api.search.brave.com/res/v1/web/search");
  url.searchParams.set("q", query);
  url.searchParams.set("count", "5");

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
    .slice(0, 5)
    .filter((r: { url?: string; title?: string }) => r.url && r.title)
    .map((r: { url: string; title: string; description?: string }, idx: number) => {
      let host = "Web";
      try {
        host = new URL(r.url).hostname.replace(/^www\./, "");
      } catch {
        // ignore invalid URL
      }
      return {
        id: `web-brave-${idx}-${r.url}`,
        kind: "web" as const,
        title: r.title,
        subtitle: r.description ? `${host} · ${r.description}` : host,
        embedUrl: r.url,
        externalUrl: r.url,
        sourceLabel: host,
      };
    });
}

async function searchWebKeyless(query: string): Promise<ExternalSearchResult[]> {
  const results: ExternalSearchResult[] = [];
  const seenUrls = new Set<string>();

  const [wikiRes, ddgRes] = await Promise.allSettled([
    fetch(
      `https://en.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(
        query
      )}&limit=3&namespace=0&format=json`,
      { signal: AbortSignal.timeout(4000) }
    ),
    fetch(
      `https://api.duckduckgo.com/?q=${encodeURIComponent(
        query
      )}&format=json&no_html=1&skip_disambig=1`,
      { signal: AbortSignal.timeout(4000) }
    ),
  ]);

  if (ddgRes.status === "fulfilled" && ddgRes.value.ok) {
    try {
      const ddg = await ddgRes.value.json();
      if (ddg.AbstractURL && ddg.Heading && !seenUrls.has(ddg.AbstractURL)) {
        seenUrls.add(ddg.AbstractURL);
        results.push({
          id: `web-ddg-abs`,
          kind: "web",
          title: ddg.Heading,
          subtitle: ddg.AbstractText || ddg.AbstractSource || "DuckDuckGo",
          embedUrl: ddg.AbstractURL,
          externalUrl: ddg.AbstractURL,
          sourceLabel: ddg.AbstractSource || "Web",
        });
      }
      if (Array.isArray(ddg.RelatedTopics)) {
        for (const topic of ddg.RelatedTopics.slice(0, 3)) {
          if (topic.FirstURL && topic.Text && !seenUrls.has(topic.FirstURL)) {
            seenUrls.add(topic.FirstURL);
            results.push({
              id: `web-ddg-${results.length}`,
              kind: "web",
              title: topic.Text.split(" - ")[0] || topic.Text,
              subtitle: topic.Text,
              embedUrl: topic.FirstURL,
              externalUrl: topic.FirstURL,
              sourceLabel: "DuckDuckGo",
            });
          }
        }
      }
    } catch {
      // ignore parse errors
    }
  }

  if (wikiRes.status === "fulfilled" && wikiRes.value.ok) {
    try {
      const wiki = await wikiRes.value.json();
      const titles: string[] = Array.isArray(wiki[1]) ? wiki[1] : [];
      const descriptions: string[] = Array.isArray(wiki[2]) ? wiki[2] : [];
      const urls: string[] = Array.isArray(wiki[3]) ? wiki[3] : [];
      for (let i = 0; i < titles.length; i++) {
        const u = urls[i];
        if (!u || seenUrls.has(u)) continue;
        seenUrls.add(u);
        results.push({
          id: `web-wiki-${i}`,
          kind: "web",
          title: titles[i],
          subtitle: descriptions[i] || "Wikipedia article",
          embedUrl: u,
          externalUrl: u,
          sourceLabel: "Wikipedia",
        });
      }
    } catch {
      // ignore parse errors
    }
  }

  return results.slice(0, 5);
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

  const cacheKey = q.toLowerCase();
  const cached = getCached(cacheKey);
  if (cached) {
    return NextResponse.json(cached);
  }

  const ytKey = process.env.YOUTUBE_API_KEY?.trim();
  const serperKey = process.env.SERPER_API_KEY?.trim();
  const braveKey = process.env.BRAVE_SEARCH_API_KEY?.trim();

  const [youtube, web] = await Promise.all([
    ytKey ? searchYouTubeWithApi(q, ytKey) : searchYouTubeKeyless(q),
    serperKey
      ? searchWebWithSerper(q, serperKey)
      : braveKey
      ? searchWebWithBrave(q, braveKey)
      : searchWebKeyless(q),
  ]);

  const payload: SearchPayload = {
    youtube,
    web,
    mode: {
      youtube: ytKey ? "api" : "keyless",
      web: serperKey || braveKey ? "api" : "keyless",
    },
  };

  setCached(cacheKey, payload);
  return NextResponse.json(payload);
}
