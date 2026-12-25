"use client";

import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowUpRight, Globe, Tag } from "lucide-react";
import {
  DEAL_CATEGORIES,
  DealCategory,
  STUDENT_DEALS,
} from "@/data/deals";

function StudentDealsContent() {
  const searchParams = useSearchParams();
  const initialCat = searchParams.get("category") as DealCategory | null;

  const [category, setCategory] = useState<DealCategory | "All">(
    initialCat && DEAL_CATEGORIES.includes(initialCat) ? initialCat : "All"
  );
  const [freeOnly, setFreeOnly] = useState(false);

  const filtered = useMemo(() => {
    return STUDENT_DEALS.filter((d) => {
      if (category !== "All" && d.category !== category) return false;
      if (freeOnly && !d.isFree) return false;
      return true;
    });
  }, [category, freeOnly]);

  const freeCount = STUDENT_DEALS.filter((d) => d.isFree).length;

  return (
    <div className="space-y-8">
      <div className="space-y-3">
        <div className="text-xs text-muted-foreground">
          <Link href="/" className="hover:text-foreground">
            Home
          </Link>{" "}
          / Student deals
        </div>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Student deals worth claiming
        </h1>
        <p className="max-w-2xl text-base text-muted-foreground">
          Free tools, cloud credit, and real student prices on AI, design,
          food, shopping, and travel. {freeCount} of {STUDENT_DEALS.length} are
          completely free.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setCategory("All")}
            className={`rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-colors cursor-pointer ${
              category === "All"
                ? "bg-primary text-primary-foreground"
                : "bg-surface text-muted-foreground shadow-[inset_0_0_0_1px_var(--line)] hover:text-foreground"
            }`}
          >
            All ({STUDENT_DEALS.length})
          </button>
          {DEAL_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-colors cursor-pointer ${
                category === cat
                  ? "bg-primary text-primary-foreground"
                  : "bg-surface text-muted-foreground shadow-[inset_0_0_0_1px_var(--line)] hover:text-foreground"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setFreeOnly((v) => !v)}
          className={`rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-colors cursor-pointer ${
            freeOnly
              ? "bg-emerald-600 text-white"
              : "bg-surface text-muted-foreground shadow-[inset_0_0_0_1px_var(--line)] hover:text-foreground"
          }`}
        >
          Free only
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((deal) => (
          <a
            key={deal.id}
            href={deal.url}
            target="_blank"
            rel="noopener noreferrer"
            className="card-surface group flex flex-col justify-between rounded-2xl p-5"
          >
            <div>
              <div className="mb-3 flex items-center justify-between gap-2 text-xs">
                <span className="font-medium text-muted-foreground">
                  {deal.provider}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 font-medium ${
                    deal.isFree
                      ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                      : "bg-sky-500/10 text-sky-700 dark:text-sky-300"
                  }`}
                >
                  {deal.badge}
                </span>
              </div>

              <h2 className="text-[16px] font-semibold text-foreground group-hover:text-brand-text transition-colors inline-flex items-center gap-1.5">
                {deal.title}
                <ArrowUpRight className="h-3.5 w-3.5 opacity-60 shrink-0" />
              </h2>

              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {deal.summary}
              </p>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-line pt-3 text-xs text-faint">
              <span className="inline-flex items-center gap-1">
                <Tag className="h-3 w-3" />
                {deal.category}
              </span>
              <span className="inline-flex items-center gap-1">
                <Globe className="h-3 w-3" />
                {deal.region}
              </span>
            </div>
          </a>
        ))}
      </div>
    </div>
  );
}

export function StudentDealsClient() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <Suspense fallback={<div className="text-sm text-muted-foreground">Loading deals...</div>}>
        <StudentDealsContent />
      </Suspense>
    </div>
  );
}
