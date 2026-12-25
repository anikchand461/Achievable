"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, CalendarClock, Layers, Search, X } from "lucide-react";
import { RESOURCES } from "@/data/resources";
import { SHELVES } from "@/data/shelves";
import { HACKATHONS } from "@/data/events";

interface PaletteItem {
  id: string;
  kind: "Resource" | "Shelf" | "Hackathon";
  title: string;
  subtitle: string;
  href: string;
  external?: boolean;
}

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

  const allItems = useMemo<PaletteItem[]>(() => {
    const resItems: PaletteItem[] = RESOURCES.map((r) => ({
      id: `r-${r.slug}`,
      kind: "Resource",
      title: r.title,
      subtitle: `${r.type} · ${r.pricing} · ${r.domain}`,
      href: `/r/${r.slug}`,
    }));
    const shelfItems: PaletteItem[] = SHELVES.map((s) => ({
      id: `s-${s.slug}`,
      kind: "Shelf",
      title: s.name,
      subtitle: s.description,
      href: `/s/${s.slug}`,
    }));
    const hackItems: PaletteItem[] = HACKATHONS.map((h) => ({
      id: `h-${h.id}`,
      kind: "Hackathon",
      title: h.title,
      subtitle: `${h.location} · ${h.deadlineLabel}`,
      href: "/hackathons",
    }));
    return [...resItems, ...shelfItems, ...hackItems];
  }, []);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allItems.slice(0, 8);
    return allItems
      .filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.subtitle.toLowerCase().includes(q) ||
          item.kind.toLowerCase().includes(q)
      )
      .slice(0, 10);
  }, [allItems, query]);

  const safeActiveIndex =
    results.length > 0 ? Math.min(activeIndex, results.length - 1) : 0;

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIndex((i) => (results.length ? (i + 1) % results.length : 0));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIndex((i) =>
          results.length ? (i - 1 + results.length) % results.length : 0
        );
      } else if (e.key === "Enter" && results[safeActiveIndex]) {
        e.preventDefault();
        router.push(results[safeActiveIndex].href);
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, results, safeActiveIndex, router, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 px-4 pt-6 sm:pt-20 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Quick search"
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl bg-surface shadow-2xl ring-1 ring-line"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-line px-4 py-3">
          <Search className="h-4 w-4 text-faint shrink-0" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            placeholder="Search resources, shelves, hackathons..."
            className="w-full bg-transparent text-sm text-foreground placeholder:text-faint focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="rounded-lg p-1 text-faint hover:text-foreground cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[min(20rem,calc(100dvh-9rem))] overflow-y-auto p-2">
          {results.length === 0 ? (
            <div className="p-6 text-center text-sm text-muted-foreground">
              No matches for &ldquo;{query}&rdquo;
            </div>
          ) : (
            results.map((item, idx) => {
              const active = idx === safeActiveIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => {
                    router.push(item.href);
                    onClose();
                  }}
                  className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors cursor-pointer ${
                    active ? "bg-surface-2" : "hover:bg-surface-2/60"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-background text-muted-foreground shadow-[inset_0_0_0_1px_var(--line)]">
                      {item.kind === "Shelf" ? (
                        <Layers className="h-3.5 w-3.5" />
                      ) : item.kind === "Hackathon" ? (
                        <CalendarClock className="h-3.5 w-3.5" />
                      ) : (
                        <Search className="h-3.5 w-3.5" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium text-foreground">
                        {item.title}
                      </div>
                      <div className="truncate text-xs text-muted-foreground">
                        {item.subtitle}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="rounded-full bg-background px-2 py-0.5 text-[11px] font-medium text-faint shadow-[inset_0_0_0_1px_var(--line)]">
                      {item.kind}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-faint" />
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="flex items-center justify-between border-t border-line bg-surface-2/60 px-4 py-2 text-[11px] text-faint">
          <span>↑↓ to navigate · Enter to open</span>
          <span>Esc to close</span>
        </div>
      </div>
    </div>
  );
}
