"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Bookmark, FileText, Trash2, Trophy } from "lucide-react";
import { PricingTier, Resource, ResourceType, RESOURCES } from "@/data/resources";
import { useSaved } from "@/components/SavedProvider";
import { useSession } from "@/components/AuthProvider";
import { ResourceCard } from "@/components/ResourceCard";
import { ShareIconButton } from "@/components/ShareButton";
import type { StoredSubmission } from "@/lib/submissions-store";

export default function SavedPage() {
  const { data: session } = useSession();
  const { savedSlugs, savedBookmarks, toggleBookmark, clearSaved } = useSaved();
  const [communityResources, setCommunityResources] = useState<Resource[]>([]);

  useEffect(() => {
    if (!session?.user) return;
    fetch("/api/submissions")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d || !Array.isArray(d.submissions)) return;
        const subs = d.submissions as StoredSubmission[];
        const mapped: Resource[] = subs
          .filter((s) => s.status === "approved")
          .map((s) => {
            let domain = s.url;
            try {
              domain = new URL(s.url).hostname.replace(/^www\./, "");
            } catch {
              // keep raw
            }
            return {
              slug: `sub-${s.id}`,
              title: s.title,
              url: s.url,
              domain,
              shelf: s.shelf,
              type: (s.type as ResourceType) || "Course",
              pricing: (s.pricing as PricingTier) || "Free",
              summary: s.note || "Community-submitted resource approved by review.",
              review: s.note || "Community-submitted resource.",
              score: 8,
              tags: ["Community Pick"],
              addedAt: s.createdAt,
              thumbnailUrl: s.thumbnailUrl ?? undefined,
            };
          });
        setCommunityResources(mapped);
      })
      .catch(() => {});
  }, [session?.user]);

  const savedResources = useMemo(() => {
    const all = [...communityResources, ...RESOURCES];
    return all.filter((r) => savedSlugs.includes(r.slug));
  }, [communityResources, savedSlugs]);
  const savedPyqs = savedBookmarks.filter((b) => b.kind === "pyq");
  const savedHackathons = savedBookmarks.filter((b) => b.kind === "hackathon");
  const totalCount = savedResources.length + savedBookmarks.length;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Saved
          </h1>
          <p className="text-base text-muted-foreground">
            Courses, cheat sheets, PYQs, and hackathons you&apos;ve bookmarked on this device.
          </p>
        </div>

        {totalCount > 0 && (
          <button
            type="button"
            onClick={clearSaved}
            className="inline-flex items-center gap-1.5 rounded-full bg-surface px-4 py-2 text-xs font-medium text-muted-foreground shadow-[inset_0_0_0_1px_var(--line)] hover:text-foreground cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear all
          </button>
        )}
      </div>

      {totalCount === 0 ? (
        <div className="rounded-3xl bg-surface p-12 text-center shadow-[var(--shadow-card)] space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-surface-2 text-muted-foreground">
            <Bookmark className="h-5 w-5" />
          </div>
          <div className="space-y-1">
            <h2 className="text-lg font-semibold">Nothing saved yet</h2>
            <p className="text-sm text-muted-foreground">
              Tap the bookmark icon on any course, PYQ, or hackathon and it shows up here.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            <Link href="/explore" className="btn-hive px-5 py-2.5 text-sm">
              Explore courses
            </Link>
            <Link
              href="/campus"
              className="inline-flex items-center rounded-full bg-surface-2 px-5 py-2.5 text-sm font-medium text-foreground shadow-[inset_0_0_0_1px_var(--line)] hover:bg-background"
            >
              Browse PYQs
            </Link>
            <Link
              href="/hackathons"
              className="inline-flex items-center rounded-full bg-surface-2 px-5 py-2.5 text-sm font-medium text-foreground shadow-[inset_0_0_0_1px_var(--line)] hover:bg-background"
            >
              Browse Hackathons
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-10">
          {savedResources.length > 0 && (
            <section className="space-y-4">
              <h2 className="text-lg font-semibold">
                Courses &amp; Resources ({savedResources.length})
              </h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {savedResources.map((resource) => (
                  <ResourceCard key={resource.slug} resource={resource} />
                ))}
              </div>
            </section>
          )}

          {savedPyqs.length > 0 && (
            <section className="space-y-4">
              <h2 className="inline-flex items-center gap-2 text-lg font-semibold">
                <FileText className="h-4 w-4 text-brand-text" />
                <span>Saved PYQs ({savedPyqs.length})</span>
              </h2>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {savedPyqs.map((item) => (
                  <div
                    key={item.key}
                    className="card-surface flex flex-col justify-between rounded-2xl p-4 space-y-3"
                  >
                    <div>
                      {item.meta && (
                        <div className="text-xs font-mono font-semibold text-brand-text">
                          {item.meta}
                        </div>
                      )}
                      <h3 className="mt-1 text-sm font-semibold text-foreground">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {item.subtitle}
                      </p>
                    </div>
                    <div className="flex items-center justify-between border-t border-line pt-2.5 text-xs">
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-brand-text hover:underline"
                      >
                        <span>Open PDF</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </a>
                      <div className="flex items-center gap-2">
                        <ShareIconButton
                          title={item.title}
                          path={`/campus?pyq=${encodeURIComponent(item.key.replace(/^pyq:/, ""))}`}
                        />
                        <button
                          type="button"
                          onClick={() => toggleBookmark(item)}
                          className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground cursor-pointer"
                        >
                          <Bookmark className="h-3.5 w-3.5 fill-current text-brand-text" />
                          <span>Remove</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {savedHackathons.length > 0 && (
            <section className="space-y-4">
              <h2 className="inline-flex items-center gap-2 text-lg font-semibold">
                <Trophy className="h-4 w-4 text-brand-text" />
                <span>Saved Hackathons ({savedHackathons.length})</span>
              </h2>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {savedHackathons.map((item) => (
                  <div
                    key={item.key}
                    className="card-surface flex flex-col justify-between rounded-2xl p-4 space-y-3"
                  >
                    <div>
                      {item.meta && (
                        <div className="text-xs font-medium text-amber-700 dark:text-amber-300">
                          {item.meta}
                        </div>
                      )}
                      <h3 className="mt-1 text-sm font-semibold text-foreground">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {item.subtitle}
                      </p>
                    </div>
                    <div className="flex items-center justify-between border-t border-line pt-2.5 text-xs">
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-brand-text hover:underline"
                      >
                        <span>Open Hackathon</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </a>
                      <div className="flex items-center gap-2">
                        <ShareIconButton
                          title={item.title}
                          path={`/hackathons?id=${encodeURIComponent(item.key.replace(/^hack:/, ""))}`}
                        />
                        <button
                          type="button"
                          onClick={() => toggleBookmark(item)}
                          className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground cursor-pointer"
                        >
                          <Bookmark className="h-3.5 w-3.5 fill-current text-brand-text" />
                          <span>Remove</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
