"use client";

import Link from "next/link";
import { ArrowRight, ArrowUpRight, Bookmark, Star } from "lucide-react";
import { Resource } from "@/data/resources";
import { getShelfBySlug } from "@/data/shelves";
import { useSaved } from "./SavedProvider";

const PRICING_STYLES: Record<Resource["pricing"], string> = {
  Free: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 ring-1 ring-emerald-500/20",
  Freemium: "bg-sky-500/12 text-sky-700 dark:text-sky-300 ring-1 ring-sky-500/20",
  Paid: "bg-amber-500/12 text-amber-800 dark:text-amber-300 ring-1 ring-amber-500/20",
};

export function ResourceCard({ resource }: { resource: Resource }) {
  const { isSaved, toggleSave } = useSaved();
  const saved = isSaved(resource.slug);
  const shelf = getShelfBySlug(resource.shelf);
  const domainInitial = resource.domain.replace(/^www\./, "").slice(0, 1).toUpperCase();

  return (
    <article className="card-surface group relative flex flex-col justify-between rounded-2xl p-5 sm:p-6">
      <div>
        <div className="mb-3.5 flex items-center justify-between gap-3 text-xs text-faint">
          <a
            href={resource.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 font-mono truncate hover:text-foreground transition-colors"
          >
            <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-surface-2 font-sans text-[10px] font-semibold text-muted-foreground ring-1 ring-line">
              {domainInitial}
            </span>
            <span className="truncate">{resource.domain}</span>
            <ArrowUpRight className="h-3 w-3 shrink-0 opacity-50 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </a>

          <div className="flex items-center gap-2 shrink-0">
            <span
              title={`Quality score: ${resource.score}/9`}
              className="inline-flex items-center gap-1 rounded-full bg-surface-2 px-2.5 py-0.5 font-mono text-[11px] font-medium text-muted-foreground"
            >
              <Star className="h-2.5 w-2.5 fill-amber-400 text-amber-400" />
              {resource.score}/9
            </span>
            <button
              type="button"
              onClick={() => toggleSave(resource.slug)}
              aria-label={saved ? `Remove ${resource.title} from saved` : `Save ${resource.title}`}
              className={`inline-flex h-7 w-7 items-center justify-center rounded-full transition-all cursor-pointer ${
                saved
                  ? "bg-brand text-brand-ink shadow-sm scale-105"
                  : "bg-surface-2 text-muted-foreground hover:text-foreground hover:bg-background"
              }`}
            >
              <Bookmark className={`h-3.5 w-3.5 ${saved ? "fill-current" : ""}`} />
            </button>
          </div>
        </div>

        <div className="mb-2.5 flex flex-wrap items-center gap-1.5 text-[11px]">
          {shelf && (
            <Link
              href={`/s/${shelf.slug}`}
              className="rounded-full bg-surface-2 px-2.5 py-0.5 font-medium text-muted-foreground hover:text-foreground transition-colors"
            >
              {shelf.name}
            </Link>
          )}
          <span className="rounded-full bg-surface-2 px-2.5 py-0.5 font-medium text-muted-foreground">
            {resource.type}
          </span>
          <span
            className={`rounded-full px-2.5 py-0.5 font-medium ${PRICING_STYLES[resource.pricing]}`}
          >
            {resource.pricing}
          </span>
        </div>

        <h3 className="text-[16.5px] font-semibold tracking-tight text-foreground group-hover:text-brand-text transition-colors">
          <Link href={`/r/${resource.slug}`}>{resource.title}</Link>
        </h3>

        <p className="mt-2 text-[13.5px] leading-relaxed text-muted-foreground line-clamp-3">
          {resource.summary}
        </p>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-line pt-3.5 text-xs">
        <Link
          href={`/r/${resource.slug}`}
          className="inline-flex items-center gap-1 font-medium text-muted-foreground hover:text-foreground transition-colors"
        >
          <span>Read review</span>
          <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
        </Link>
        <a
          href={resource.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 font-medium text-brand-text hover:underline"
        >
          <span>Open resource</span>
          <ArrowUpRight className="h-3 w-3" />
        </a>
      </div>
    </article>
  );
}
