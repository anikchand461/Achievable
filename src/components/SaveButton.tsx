"use client";

import { Bookmark } from "lucide-react";
import { useSaved } from "./SavedProvider";

export function SaveButton({ slug, title }: { slug: string; title: string }) {
  const { isSaved, toggleSave } = useSaved();
  const saved = isSaved(slug);

  return (
    <button
      type="button"
      onClick={() => toggleSave(slug)}
      aria-label={saved ? `Remove ${title} from saved` : `Save ${title}`}
      className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-colors cursor-pointer ${
        saved
          ? "bg-brand text-brand-ink"
          : "bg-surface-2 text-foreground shadow-[inset_0_0_0_1px_var(--line)] hover:bg-background"
      }`}
    >
      <Bookmark className={`h-4 w-4 ${saved ? "fill-current" : ""}`} />
      <span>{saved ? "Saved" : "Save"}</span>
    </button>
  );
}
