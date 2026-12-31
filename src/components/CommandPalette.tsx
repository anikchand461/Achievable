"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarClock,
  FileText,
  Globe,
  Layers,
  Loader2,
  Play,
  Search,
  X,
} from "lucide-react";
import { RESOURCES } from "@/data/resources";
import { SHELVES } from "@/data/shelves";
import { fuzzyScore } from "@/lib/fuzzy";
import { HACKATHONS, PROGRAMS } from "@/data/events";
import { HIT_PYQS, MAKAUT_PYQS, type PyqPaper } from "@/data/makaut";
import { LEARNING_PATHS } from "@/data/paths";
import { STUDENT_DEALS } from "@/data/deals";
import { CONTRIBUTOR_BOOKS } from "@/data/contributor-resources";
import type { StoredSubmission } from "@/lib/submissions-store";
import type { ExternalSearchResult } from "@/app/search-api/route";
import { InAppViewerModal } from "./InAppViewerModal";
import resourceThumbnails from "@/data/resource-thumbnails.json";
import hackathonThumbnails from "@/data/hackathon-thumbnails.json";

const RES_THUMBS = resourceThumbnails as Record<string, string | undefined>;
const HACK_THUMBS = hackathonThumbnails as Record<string, string | undefined>;

interface SiteItem {
  id: string;
  section: "site";
  kind:
    | "Resource"
    | "Shelf"
    | "Roadmap"
    | "Deal"
    | "Book"
    | "Open Source"
    | "Hackathon"
    | "HIT PYQ"
    | "MAKAUT PYQ";
  title: string;
  subtitle: string;
  href: string;
  embedUrl?: string;
  externalUrl?: string;
  searchText?: string;
}

interface InternetItem {
  id: string;
  section: "internet";
  kind: "youtube" | "web";
  title: string;
  subtitle: string;
  embedUrl: string;
  externalUrl: string;
  thumbnail?: string;
  sourceLabel: string;
}

type UnifiedItem = SiteItem | InternetItem;

export function CommandPalette({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [internetState, setInternetState] = useState<{
    query: string;
    youtube: ExternalSearchResult[];
    web: ExternalSearchResult[];
    blockedReason?: string;
  }>({ query: "", youtube: [], web: [] });
  const [loadingQuery, setLoadingQuery] = useState<string | null>(null);
  const [viewerItem, setViewerItem] = useState<{
    title: string;
    subtitle: string;
    embedUrl: string;
    officialUrl: string;
    isVideo?: boolean;
  } | null>(null);
  const [approvedSubmissions, setApprovedSubmissions] = useState<StoredSubmission[]>([]);
  const [dynamicPyqs, setDynamicPyqs] = useState<PyqPaper[]>([]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;

    fetch("/api/submissions")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (cancelled || !d) return;
        const subs: StoredSubmission[] = Array.isArray(d.submissions) ? d.submissions : [];
        setApprovedSubmissions(subs.filter((s) => s.status === "approved"));
      })
      .catch(() => {});

    fetch("/api/pyqs")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (cancelled || !d) return;
        const papers: PyqPaper[] = Array.isArray(d.papers) ? d.papers : [];
        setDynamicPyqs(papers);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [open]);

  const allSiteItems = useMemo<SiteItem[]>(() => {
    const resItems: SiteItem[] = RESOURCES.map((r) => ({
      id: `r-${r.slug}`,
      section: "site",
      kind: "Resource",
      title: r.title,
      subtitle: `${r.type} · ${r.pricing} · ${r.domain}`,
      href: `/r/${r.slug}`,
      searchText: `${r.summary} ${r.tags.join(" ")} ${r.shelf}`,
    }));
    const communityItems: SiteItem[] = approvedSubmissions.map((s) => {
      let domain = s.url;
      try {
        domain = new URL(s.url).hostname.replace(/^www\./, "");
      } catch {
        // keep raw
      }
      return {
        id: `sub-${s.id}`,
        section: "site",
        kind: "Resource",
        title: s.title,
        subtitle: `${s.type} · ${s.pricing} · ${domain}`,
        href: "/explore",
        embedUrl: s.url,
        externalUrl: s.url,
        searchText: `${s.note ?? ""} ${s.shelf} Community Pick`,
      };
    });
    const shelfItems: SiteItem[] = SHELVES.map((s) => ({
      id: `s-${s.slug}`,
      section: "site",
      kind: "Shelf",
      title: s.name,
      subtitle: s.description,
      href: `/s/${s.slug}`,
    }));
    const pathItems: SiteItem[] = LEARNING_PATHS.map((p) => ({
      id: `path-${p.slug}`,
      section: "site",
      kind: "Roadmap",
      title: p.title,
      subtitle: `${p.audience} · ${p.duration}`,
      href: `/paths#${p.slug}`,
      searchText: p.subtitle,
    }));
    const dealItems: SiteItem[] = STUDENT_DEALS.map((d) => ({
      id: `deal-${d.id}`,
      section: "site",
      kind: "Deal",
      title: d.title,
      subtitle: `${d.provider} · ${d.badge} · ${d.category}`,
      href: "/deals",
      searchText: d.summary,
    }));
    const bookItems: SiteItem[] = CONTRIBUTOR_BOOKS.map((b) => ({
      id: b.id,
      section: "site",
      kind: "Book",
      title: b.title,
      subtitle: `${b.category.replace(/_/g, " ")} · by ${b.contributor}`,
      href: "/books",
      embedUrl: b.embedUrl,
      externalUrl: b.readUrl,
      searchText: b.filename,
    }));
    const hackItems: SiteItem[] = HACKATHONS.map((h) => ({
      id: `h-${h.id}`,
      section: "site",
      kind: "Hackathon",
      title: h.title,
      subtitle: `${h.location} · ${h.deadlineLabel}`,
      href: "/hackathons",
    }));
    const programItems: SiteItem[] = PROGRAMS.map((p) => ({
      id: `prog-${p.id}`,
      section: "site",
      kind: "Open Source",
      title: p.title,
      subtitle: `${p.organizer} · ${p.timeline} · ${p.stipend}`,
      href: "/programs",
    }));
    const staticPyqKeys = new Set(
      [...HIT_PYQS, ...MAKAUT_PYQS].map((p) => `${p.id}|${p.url}`)
    );
    const hitPyqItems: SiteItem[] = HIT_PYQS.map((p) => ({
      id: `pyq-hit-${p.id}`,
      section: "site",
      kind: "HIT PYQ",
      title: p.subject,
      subtitle: `${p.code} · ${p.branch} · Sem ${p.semester} · ${p.years}`,
      href: "/campus#pyqs",
      embedUrl: p.url,
      externalUrl: p.url,
    }));
    const makautPyqItems: SiteItem[] = MAKAUT_PYQS.map((p) => ({
      id: `pyq-makaut-${p.id}`,
      section: "site",
      kind: "MAKAUT PYQ",
      title: p.subject,
      subtitle: `${p.code} · ${p.branch} · Sem ${p.semester} · ${p.years}`,
      href: "/campus#pyqs",
      embedUrl: p.url,
      externalUrl: p.url,
    }));
    const extraPyqItems: SiteItem[] = dynamicPyqs
      .filter((p) => !staticPyqKeys.has(`${p.id}|${p.url}`))
      .map((p) => ({
        id: `pyq-dyn-${p.id}`,
        section: "site",
        kind: p.code.startsWith("HIT") ? "HIT PYQ" : "MAKAUT PYQ",
        title: p.subject,
        subtitle: `${p.code} · ${p.branch} · Sem ${p.semester} · ${p.years}`,
        href: "/campus#pyqs",
        embedUrl: p.url,
        externalUrl: p.url,
      }));
    return [
      ...communityItems,
      ...resItems,
      ...shelfItems,
      ...pathItems,
      ...dealItems,
      ...bookItems,
      ...programItems,
      ...hackItems,
      ...hitPyqItems,
      ...makautPyqItems,
      ...extraPyqItems,
    ];
  }, [approvedSubmissions, dynamicPyqs]);

  const siteResults = useMemo(() => {
    const q = query.trim();
    if (!q) return allSiteItems.slice(0, 6);
    return allSiteItems
      .map((item) => ({
        item,
        score: fuzzyScore(q, [item.title, item.subtitle, item.kind, item.searchText ?? ""]),
      }))
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 7)
      .map((entry) => entry.item);
  }, [allSiteItems, query]);

  useEffect(() => {
    const q = query.trim();
    if (!open || q.length < 2) {
      return;
    }

    const controller = new AbortController();

    const timer = setTimeout(() => {
      setLoadingQuery(q);
      fetch(`/search-api?q=${encodeURIComponent(q)}`, {
        signal: controller.signal,
      })
        .then((r) => r.json())
        .then((data) => {
          setInternetState({
            query: q,
            youtube: Array.isArray(data.youtube) ? data.youtube : [],
            web: Array.isArray(data.web) ? data.web : [],
            blockedReason: data.blocked ? data.reason : undefined,
          });
        })
        .catch((err) => {
          if (err?.name !== "AbortError") {
            setInternetState({ query: q, youtube: [], web: [] });
          }
        })
        .finally(() => {
          if (!controller.signal.aborted) {
            setLoadingQuery((prev) => (prev === q ? null : prev));
          }
        });
    }, 300);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [open, query]);

  const trimmedQuery = query.trim();
  const internetLoading = trimmedQuery.length >= 2 && loadingQuery === trimmedQuery;
  const blockedReason =
    trimmedQuery.length >= 2 && internetState.query === trimmedQuery
      ? internetState.blockedReason
      : undefined;

  const internetItems = useMemo<InternetItem[]>(() => {
    if (trimmedQuery.length < 2 || internetState.query !== trimmedQuery) {
      return [];
    }
    return [...internetState.youtube, ...internetState.web].map((r) => ({
      id: r.id,
      section: "internet",
      kind: r.kind,
      title: r.title,
      subtitle: r.subtitle,
      embedUrl: r.embedUrl,
      externalUrl: r.externalUrl,
      thumbnail: r.thumbnail,
      sourceLabel: r.sourceLabel,
    }));
  }, [trimmedQuery, internetState]);

  const allFlatResults = useMemo<UnifiedItem[]>(
    () => [...siteResults, ...internetItems],
    [siteResults, internetItems]
  );

  const safeActiveIndex =
    allFlatResults.length > 0 ? Math.min(activeIndex, allFlatResults.length - 1) : 0;

  const activateItem = (item: UnifiedItem) => {
    if (item.section === "internet") {
      setViewerItem({
        title: item.title,
        subtitle:
          item.kind === "youtube"
            ? item.subtitle
            : `${item.sourceLabel} · Viewing inside CampusHive`,
        embedUrl: item.embedUrl,
        officialUrl: item.externalUrl,
        isVideo: item.kind === "youtube",
      });
      onClose();
      return;
    }

    if (item.embedUrl && item.externalUrl) {
      setViewerItem({
        title: item.title,
        subtitle: `${item.kind} · ${item.subtitle}`,
        embedUrl: item.embedUrl,
        officialUrl: item.externalUrl,
      });
      onClose();
      return;
    }

    router.push(item.href);
    onClose();
  };

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIndex((i) =>
          allFlatResults.length ? (i + 1) % allFlatResults.length : 0
        );
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIndex((i) =>
          allFlatResults.length
            ? (i - 1 + allFlatResults.length) % allFlatResults.length
            : 0
        );
      } else if (e.key === "Enter" && allFlatResults[safeActiveIndex]) {
        e.preventDefault();
        activateItem(allFlatResults[safeActiveIndex]);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, allFlatResults, safeActiveIndex, onClose]);

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 px-4 pt-6 sm:pt-16 backdrop-blur-xs"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label="Quick search"
        >
          <div
            className="animate-pop-in w-full max-w-2xl overflow-hidden rounded-[28px] border border-[var(--border)] bg-surface shadow-[var(--shadow-lift)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="border-b border-line p-3.5">
              <div className="flex items-center gap-3 rounded-full neu-inset px-4 py-2.5">
                <Search className="h-4 w-4 text-brand-text shrink-0" />
                <input
                  autoFocus
                  type="text"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setActiveIndex(0);
                  }}
                  placeholder="Search CampusHive, PYQs, YouTube lectures, or the web..."
                  className="w-full bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
                />
                {internetLoading && (
                  <Loader2 className="h-4 w-4 animate-spin text-brand-text shrink-0" />
                )}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close search"
                  className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full neu-pill text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="max-h-[min(28rem,calc(100dvh-10rem))] overflow-y-auto p-3 space-y-3">
              {/* Top Section: On CampusHive */}
              <div>
                <div className="px-3 py-1 text-[10.5px] font-semibold uppercase tracking-wider text-faint">
                  On CampusHive
                </div>
                {siteResults.length === 0 ? (
                  <div className="px-3 py-3 text-xs text-muted-foreground">
                    No CampusHive matches for &ldquo;{query}&rdquo;
                  </div>
                ) : (
                  <div className="space-y-1">
                    {siteResults.map((item, idx) => {
                      const active = idx === safeActiveIndex;
                      const thumb =
                        item.kind === "Resource"
                          ? RES_THUMBS[item.id.replace(/^r-/, "")]
                          : item.kind === "Hackathon"
                          ? HACK_THUMBS[item.id.replace(/^h-/, "")]
                          : undefined;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onMouseEnter={() => setActiveIndex(idx)}
                          onClick={() => activateItem(item)}
                          className={`flex w-full items-center justify-between gap-3 rounded-2xl px-3 py-2 text-left transition-all cursor-pointer ${
                            active
                              ? "bg-brand-soft ring-1 ring-brand/35 shadow-xs"
                              : "hover:bg-surface-2/70"
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            {thumb ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={thumb}
                                alt=""
                                loading="lazy"
                                className="h-9 w-12 shrink-0 rounded-xl object-cover border border-line bg-surface-2"
                              />
                            ) : (
                              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl neu-inset text-brand-text">
                                {item.kind === "Shelf" ? (
                                  <Layers className="h-4 w-4" />
                                ) : item.kind === "Hackathon" ? (
                                  <CalendarClock className="h-4 w-4" />
                                ) : item.kind === "HIT PYQ" || item.kind === "MAKAUT PYQ" ? (
                                  <FileText className="h-4 w-4" />
                                ) : (
                                  <Search className="h-4 w-4" />
                                )}
                              </span>
                            )}
                            <div className="min-w-0">
                              <div className="truncate text-sm font-semibold text-foreground">
                                {item.title}
                              </div>
                              <div className="truncate text-xs text-muted-foreground">
                                {item.subtitle}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="rounded-full neu-pill px-2.5 py-0.5 text-[10.5px] font-semibold text-muted-foreground">
                              {item.kind}
                            </span>
                            <ArrowRight className="h-3.5 w-3.5 text-brand-text" />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Lower Section: From the Internet */}
              {trimmedQuery.length >= 2 && (
                <div className="border-t border-line pt-2.5">
                  <div className="flex items-center justify-between px-3 py-1">
                    <span className="text-[10.5px] font-semibold uppercase tracking-wider text-brand-text">
                      From the Internet (YouTube &amp; Web)
                    </span>
                    {internetLoading && (
                      <span className="text-[11px] text-muted-foreground">
                        Fetching results...
                      </span>
                    )}
                  </div>

                  {blockedReason ? (
                    <div className="px-3 py-2 text-xs text-muted-foreground">
                      {blockedReason}
                    </div>
                  ) : internetItems.length > 0 ? (
                    <div className="space-y-1">
                      {internetItems.map((item, idx) => {
                        const flatIdx = siteResults.length + idx;
                        const active = flatIdx === safeActiveIndex;
                        return (
                          <div
                            key={item.id}
                            onMouseEnter={() => setActiveIndex(flatIdx)}
                            className={`flex w-full items-center justify-between gap-2 rounded-2xl px-3 py-2 transition-all ${
                              active
                                ? "bg-brand-soft ring-1 ring-brand/35 shadow-xs"
                                : "hover:bg-surface-2/70"
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => activateItem(item)}
                              className="flex flex-1 items-center gap-3 min-w-0 text-left cursor-pointer"
                            >
                              {item.kind === "youtube" && item.thumbnail ? (
                                <div className="relative h-9 w-14 shrink-0 overflow-hidden rounded-xl border border-line bg-black">
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img
                                    src={item.thumbnail}
                                    alt=""
                                    loading="lazy"
                                    className="h-full w-full object-cover"
                                  />
                                  <span className="absolute inset-0 flex items-center justify-center bg-black/25">
                                    <Play className="h-3.5 w-3.5 fill-white text-white drop-shadow" />
                                  </span>
                                </div>
                              ) : (
                                <span
                                  className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl neu-inset ${
                                    item.kind === "youtube"
                                      ? "text-brand-text"
                                      : "text-honey-text"
                                  }`}
                                >
                                  {item.kind === "youtube" ? (
                                    <Play className="h-4 w-4 fill-current" />
                                  ) : (
                                    <Globe className="h-4 w-4" />
                                  )}
                                </span>
                              )}
                              <div className="min-w-0">
                                <div className="truncate text-sm font-semibold text-foreground">
                                  {item.title}
                                </div>
                                <div className="truncate text-xs text-muted-foreground">
                                  {item.kind === "youtube"
                                    ? `CampusHive Video · ${item.subtitle}`
                                    : item.subtitle}
                                </div>
                              </div>
                            </button>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => activateItem(item)}
                                className="rounded-full bg-brand px-3 py-1 text-[11px] font-semibold text-white shadow-xs hover:brightness-110 cursor-pointer"
                              >
                                {item.kind === "youtube" ? "Play here" : "Open inside"}
                              </button>
                              <a
                                href={item.externalUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                title="Open externally"
                                onClick={(e) => e.stopPropagation()}
                                className="inline-flex h-7 w-7 items-center justify-center rounded-full neu-pill text-muted-foreground hover:text-foreground"
                              >
                                <ArrowUpRight className="h-3.5 w-3.5" />
                              </a>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : !internetLoading ? (
                    <div className="px-3 py-2 text-xs text-muted-foreground">
                      No direct snippets returned—use quick external search below:
                    </div>
                  ) : null}

                  {!blockedReason && (
                    <div className="mt-1 flex flex-wrap items-center gap-2 px-3 pb-1">
                      <a
                        href={`https://www.youtube.com/results?search_query=${encodeURIComponent(
                          trimmedQuery
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-full bg-surface-2 px-2.5 py-1 text-[11px] text-muted-foreground hover:text-foreground"
                      >
                        <span>Search YouTube</span>
                        <ArrowUpRight className="h-3 w-3" />
                      </a>
                      <a
                        href={`https://www.google.com/search?q=${encodeURIComponent(
                          trimmedQuery
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-full bg-surface-2 px-2.5 py-1 text-[11px] text-muted-foreground hover:text-foreground"
                      >
                        <span>Search Google</span>
                        <ArrowUpRight className="h-3 w-3" />
                      </a>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between border-t border-line bg-surface-2/60 px-4 py-2 text-[11px] text-faint">
              <span>↑↓ to navigate · Enter to open inside CampusHive</span>
              <span>Esc to close</span>
            </div>
          </div>
        </div>
      )}

      <InAppViewerModal
        open={Boolean(viewerItem)}
        title={viewerItem?.title ?? ""}
        subtitle={viewerItem?.subtitle}
        url={viewerItem?.embedUrl ?? ""}
        officialUrl={viewerItem?.officialUrl}
        isVideo={viewerItem?.isVideo}
        onClose={() => setViewerItem(null)}
      />
    </>
  );
}
