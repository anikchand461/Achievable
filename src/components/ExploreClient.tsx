"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Check, ChevronDown, Search, SlidersHorizontal, X } from "lucide-react";
import {
  RESOURCES,
  PricingTier,
  Resource,
  ResourceLevel,
  ResourceType,
  getResourceLevel,
} from "@/data/resources";
import { SHELVES } from "@/data/shelves";
import { ResourceCard } from "./ResourceCard";
import { UnlockMoreCard } from "./UnlockMoreCard";
import { useSession } from "./AuthProvider";
import type { StoredSubmission } from "@/lib/submissions-store";
import { fuzzyScore } from "@/lib/fuzzy";

const GUEST_EXPLORE_LIMIT = 5;

const TYPES: Array<ResourceType | "All"> = [
  "All",
  "Course",
  "Tool",
  "Article",
  "Book",
  "Sheet",
];

const PRICINGS: Array<PricingTier | "All"> = [
  "All",
  "Free",
  "Freemium",
  "Paid",
];

const LEVELS: Array<ResourceLevel | "All"> = [
  "All",
  "Beginner",
  "Intermediate",
  "Advanced",
];

export function ExploreClient() {
  const { status } = useSession();
  const isAuthenticated = status === "authenticated";
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") ?? "";
  const initialShelf = searchParams.get("shelf") ?? "all";

  const [query, setQuery] = useState(initialQuery);
  const [shelf, setShelf] = useState(initialShelf);
  const [type, setType] = useState<ResourceType | "All">("All");
  const [typeMenuOpen, setTypeMenuOpen] = useState(false);
  const [pricing, setPricing] = useState<PricingTier | "All">("All");
  const [level, setLevel] = useState<ResourceLevel | "All">("All");
  const typeMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (typeMenuRef.current && !typeMenuRef.current.contains(e.target as Node)) {
        setTypeMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setTypeMenuOpen(false);
    };
    window.addEventListener("mousedown", onClickOutside);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("mousedown", onClickOutside);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);
  const [sort, setSort] = useState<"score" | "newest" | "title">("score");
  const [approvedResources, setApprovedResources] = useState<Resource[]>([]);

  useEffect(() => {
    if (!isAuthenticated) return;
    fetch("/api/submissions")
      .then((r) => r.json())
      .then((d) => {
        const subs: StoredSubmission[] = d.submissions ?? [];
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
        setApprovedResources(mapped);
      })
      .catch(() => {});
  }, [isAuthenticated]);

  const allResources = useMemo(
    () => [...approvedResources, ...RESOURCES],
    [approvedResources]
  );

  const filtered = useMemo(() => {
    const q = query.trim();
    const scored = allResources
      .filter((r) => {
        if (shelf !== "all" && r.shelf !== shelf) return false;
        if (type !== "All" && r.type !== type) return false;
        if (pricing !== "All" && r.pricing !== pricing) return false;
        if (level !== "All" && getResourceLevel(r) !== level) return false;
        return true;
      })
      .map((r) => ({
        r,
        matchScore: q
          ? fuzzyScore(q, [
              r.title,
              r.summary,
              r.domain,
              r.shelf,
              r.type,
              r.tags.join(" "),
            ])
          : 1,
      }))
      .filter((entry) => entry.matchScore > 0);

    scored.sort((a, b) => {
      if (q && sort === "score" && b.matchScore !== a.matchScore) {
        return b.matchScore - a.matchScore;
      }
      if (sort === "score") {
        return b.r.score - a.r.score || b.r.addedAt.localeCompare(a.r.addedAt);
      }
      if (sort === "newest") return b.r.addedAt.localeCompare(a.r.addedAt);
      return a.r.title.localeCompare(b.r.title);
    });

    return scored.map((entry) => entry.r);
  }, [allResources, query, shelf, type, pricing, level, sort]);

  const hasFilters =
    query.trim() !== "" ||
    shelf !== "all" ||
    type !== "All" ||
    pricing !== "All" ||
    level !== "All";

  const resetFilters = () => {
    setQuery("");
    setShelf("all");
    setType("All");
    setPricing("All");
    setLevel("All");
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-surface p-4 sm:p-5 shadow-[var(--shadow-card)] space-y-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-faint" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search courses, tools, books, sheets, tags..."
              className="h-10 w-full rounded-xl bg-background pr-4 pl-10 text-sm text-foreground placeholder:text-faint shadow-[inset_0_0_0_1px_var(--line)] focus:outline-none focus:ring-2 focus:ring-brand/40"
            />
          </div>

          <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2">
            <select
              value={shelf}
              onChange={(e) => setShelf(e.target.value)}
              aria-label="Filter by shelf"
              className="h-10 w-full sm:w-auto min-w-0 rounded-xl bg-background px-3 text-sm text-foreground shadow-[inset_0_0_0_1px_var(--line)] focus:outline-none"
            >
              <option value="all">All shelves ({SHELVES.length})</option>
              {SHELVES.map((s) => (
                <option key={s.slug} value={s.slug}>
                  {s.name}
                </option>
              ))}
            </select>

            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as "score" | "newest" | "title")}
              aria-label="Sort resources"
              className="h-10 w-full sm:w-auto min-w-0 rounded-xl bg-background px-3 text-sm text-foreground shadow-[inset_0_0_0_1px_var(--line)] focus:outline-none"
            >
              <option value="score">Highest rated</option>
              <option value="newest">Newest first</option>
              <option value="title">A – Z</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
          <div className="relative" ref={typeMenuRef}>
            <button
              type="button"
              onClick={() => setTypeMenuOpen((v) => !v)}
              aria-expanded={typeMenuOpen}
              className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium transition-all cursor-pointer ${
                type !== "All"
                  ? "bg-primary text-primary-foreground shadow-[0_0_18px_rgba(99,102,241,0.45)]"
                  : "border border-line bg-surface-2 text-foreground hover:border-indigo-500/40"
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Type: {type}</span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-200 ${
                  typeMenuOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {typeMenuOpen && (
              <div className="animate-pop-in absolute left-0 top-10 z-30 w-44 rounded-2xl border border-line bg-surface/95 p-1.5 backdrop-blur-xl shadow-[var(--shadow-lift)]">
                {TYPES.map((t) => {
                  const active = type === t;
                  return (
                    <button
                      key={t}
                      type="button"
                      onClick={() => {
                        setType(t);
                        setTypeMenuOpen(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                        active
                          ? "bg-indigo-500/15 text-indigo-300"
                          : "text-muted-foreground hover:bg-surface-2 hover:text-foreground"
                      }`}
                    >
                      <span>{t}</span>
                      {active && <Check className="h-3.5 w-3.5 text-indigo-400" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-xs font-medium text-faint">Level:</span>
            {LEVELS.map((lv) => (
              <button
                key={lv}
                type="button"
                onClick={() => setLevel(lv)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  level === lv
                    ? "bg-emerald-500 text-white"
                    : "bg-surface-2 text-muted-foreground hover:text-foreground"
                }`}
              >
                {lv}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-xs font-medium text-faint">Pricing:</span>
            {PRICINGS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPricing(p)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  pricing === p
                    ? "bg-primary text-primary-foreground"
                    : "bg-surface-2 text-muted-foreground hover:text-foreground"
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>
          {isAuthenticated ? (
            <>
              Showing <strong className="text-foreground">{filtered.length}</strong>{" "}
              {filtered.length === 1 ? "resource" : "resources"}
            </>
          ) : (
            <>
              Showing top{" "}
              <strong className="text-foreground">
                {Math.min(GUEST_EXPLORE_LIMIT, filtered.length)}
              </strong>{" "}
              of <strong className="text-foreground">{filtered.length}</strong>{" "}
              courses · Sign in to view &amp; open all
            </>
          )}
        </span>
        {hasFilters && (
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1 text-xs font-medium text-brand-text hover:underline cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
            Reset filters
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-surface p-10 text-center shadow-[var(--shadow-card)]">
          <p className="text-base font-medium text-foreground">
            No matching picks found.
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Try clearing a filter or searching for a broader keyword.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 inline-flex items-center rounded-full bg-primary px-4 py-2 text-xs font-medium text-primary-foreground cursor-pointer"
          >
            Show all resources
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {(isAuthenticated
              ? filtered
              : filtered.slice(0, GUEST_EXPLORE_LIMIT)
            ).map((resource) => (
              <ResourceCard key={resource.slug} resource={resource} />
            ))}
          </div>

          {!isAuthenticated && filtered.length > GUEST_EXPLORE_LIMIT && (
            <UnlockMoreCard
              title={`+${filtered.length - GUEST_EXPLORE_LIMIT} more courses & resources hidden`}
              description="Sign in with Google to view all 67+ curated courses, open lessons, and save bookmarks."
              nextPath="/explore"
            />
          )}
        </div>
      )}
    </div>
  );
}
