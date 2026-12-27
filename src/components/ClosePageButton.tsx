"use client";

import { useRouter } from "next/navigation";
import { X } from "lucide-react";

export function ClosePageButton({ fallbackHref = "/campus" }: { fallbackHref?: string }) {
  const router = useRouter();

  const handleClose = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push(fallbackHref);
    }
  };

  return (
    <button
      type="button"
      onClick={handleClose}
      aria-label="Close course"
      title="Close and go back"
      className="inline-flex items-center gap-1 rounded-full border border-line bg-surface-2 px-2.5 py-1 text-xs font-medium text-muted-foreground hover:text-foreground hover:border-indigo-500/40 transition-colors cursor-pointer"
    >
      <X className="h-3.5 w-3.5" />
      <span>Close</span>
    </button>
  );
}
