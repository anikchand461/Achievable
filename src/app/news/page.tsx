"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Flame, MessageSquare, Newspaper, RefreshCw, Search } from "lucide-react";
import funNewsThumbnails from "@/data/fun-news-thumbnails.json";

const NEWS_SOURCE_THUMBNAILS: Record<DevNewsItem["source"], string> = {
  "Hacker News": funNewsThumbnails.news["hacker-news"],
  "Dev.to": funNewsThumbnails.news["dev-to"],
  "Lobste.rs": funNewsThumbnails.news["lobsters"],
};

type NewsSource = "All" | "Hacker News" | "Dev.to" | "Lobste.rs";

interface DevNewsItem {
  id: string;
  title: string;
  url: string;
  source: "Hacker News" | "Dev.to" | "Lobste.rs";
  domain: string;
  score: number;
  commentsCount: number;
  tags: string[];
  publishedAt: string;
}

const SOURCES: NewsSource[] = ["All", "Hacker News", "Dev.to", "Lobste.rs"];

const SOURCE_BADGES: Record<DevNewsItem["source"], string> = {
  "Hacker News": "bg-amber-500/12 text-amber-800 dark:text-amber-300",
  "Dev.to": "bg-indigo-500/12 text-indigo-700 dark:text-indigo-300",
  "Lobste.rs": "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300",
};

export default function TechFeedPage() {
  const [articles, setArticles] = useState<DevNewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncedAt, setSyncedAt] = useState<string | null>(null);
  const [source, setSource] = useState<NewsSource>("All");
  const [query, setQuery] = useState("");

  const loadNews = () => {
    setLoading(true);
    fetch("/api/news")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (Array.isArray(data?.articles)) {
          setArticles(data.articles);
          setSyncedAt(
            new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
          );
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadNews();
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return articles.filter((item) => {
      if (source !== "All" && item.source !== source) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.domain.toLowerCase().includes(q) ||
        item.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [articles, source, query]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-8">
      <div className="space-y-3">
        <div className="text-xs text-muted-foreground">
          <Link href="/" className="hover:text-foreground">
            Home
          </Link>{" "}
          / Tech Feed
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-2 rounded-full bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-600 dark:text-indigo-300">
            <Newspaper className="h-3.5 w-3.5" />
            <span>
              {loading
                ? "Syncing live feed…"
                : syncedAt
                ? `Synced · ${syncedAt}`
                : "Live Developer News"}
            </span>
          </div>
          <button
            type="button"
            onClick={loadNews}
            disabled={loading}
            className="inline-flex items-center gap-1 rounded-full bg-surface px-3 py-1 text-xs font-medium text-muted-foreground shadow-[inset_0_0_0_1px_var(--line)] hover:text-foreground cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`h-3 w-3 ${loading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>
        </div>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Dev tech feed
        </h1>
        <p className="max-w-2xl text-base text-muted-foreground">
          Top engineering stories, tutorials, and discussions from Hacker News,
          Dev.to, and Lobste.rs — refreshed automatically.
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {SOURCES.map((s) => {
            const active = source === s;
            return (
              <button
                key={s}
                type="button"
                onClick={() => setSource(s)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? "bg-primary text-primary-foreground"
                    : "bg-surface text-muted-foreground hover:text-foreground shadow-[inset_0_0_0_1px_var(--line)]"
                }`}
              >
                {s}
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter topics or domains..."
            className="h-9 w-full rounded-full bg-surface pl-8 pr-3 text-xs text-foreground shadow-[inset_0_0_0_1px_var(--line)] focus:outline-none focus:ring-2 focus:ring-brand/40"
          />
        </div>
      </div>

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-36 animate-pulse rounded-2xl bg-surface shadow-[var(--shadow-card)]"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl bg-surface p-8 text-center text-sm text-muted-foreground shadow-[var(--shadow-card)] space-y-3">
          <p>No stories matched your filter right now.</p>
          <button
            type="button"
            onClick={() => {
              setSource("All");
              setQuery("");
            }}
            className="inline-flex items-center rounded-full bg-primary px-4 py-2 text-xs font-medium text-primary-foreground cursor-pointer"
          >
            Clear all filters
          </button>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((item) => {
            const sourceThumb = NEWS_SOURCE_THUMBNAILS[item.source];
            return (
            <a
              key={item.id}
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="card-surface group flex min-w-0 flex-col justify-between overflow-hidden rounded-2xl p-5"
            >
              <div className="flex min-w-0 items-start gap-3.5">
                {sourceThumb && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={sourceThumb}
                    alt={item.source}
                    loading="lazy"
                    className="h-14 w-20 shrink-0 rounded-xl object-cover border border-line bg-surface-2"
                  />
                )}
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-medium shrink-0 ${SOURCE_BADGES[item.source]}`}
                    >
                      {item.source}
                    </span>
                    <span className="truncate font-mono text-[11px] text-faint">
                      {item.domain}
                    </span>
                  </div>

                  <h2 className="text-[15.5px] font-semibold leading-snug text-foreground group-hover:text-brand-text transition-colors">
                    {item.title}
                  </h2>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-xs text-muted-foreground">
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center gap-1">
                    <Flame className="h-3.5 w-3.5 text-amber-500" />
                    {item.score}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MessageSquare className="h-3.5 w-3.5 text-faint" />
                    {item.commentsCount}
                  </span>
                </div>

                <span className="inline-flex items-center gap-1 font-medium text-brand-text">
                  Read
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </a>
            );
          })}
        </div>
      )}
    </div>
  );
}
