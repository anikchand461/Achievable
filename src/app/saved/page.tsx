"use client";

import Link from "next/link";
import { Bookmark, Trash2 } from "lucide-react";
import { RESOURCES } from "@/data/resources";
import { useSaved } from "@/components/SavedProvider";
import { ResourceCard } from "@/components/ResourceCard";

export default function SavedPage() {
  const { savedSlugs, clearSaved } = useSaved();
  const savedResources = RESOURCES.filter((r) => savedSlugs.includes(r.slug));

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Saved
          </h1>
          <p className="text-base text-muted-foreground">
            Picks you&apos;ve saved. Stored locally in this browser for quick
            access.
          </p>
        </div>

        {savedResources.length > 0 && (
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

      {savedResources.length === 0 ? (
        <div className="rounded-3xl bg-surface p-12 text-center shadow-[var(--shadow-card)] space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-surface-2 text-muted-foreground">
            <Bookmark className="h-5 w-5" />
          </div>
          <div className="space-y-1">
            <h2 className="text-lg font-semibold">Nothing saved yet</h2>
            <p className="text-sm text-muted-foreground">
              Tap the bookmark icon on any card and it shows up here, on this
              device.
            </p>
          </div>
          <div>
            <Link href="/explore" className="btn-hive px-5 py-2.5 text-sm">
              Find something to save
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {savedResources.map((resource) => (
            <ResourceCard key={resource.slug} resource={resource} />
          ))}
        </div>
      )}
    </div>
  );
}
