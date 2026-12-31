"use client";

import { useState } from "react";
import { Check, Forward, Share2 } from "lucide-react";
import { shareCampusHiveLink } from "@/lib/share";

interface ShareButtonProps {
  slug: string;
  title: string;
}

export function ShareButton({ slug, title }: ShareButtonProps) {
  const [copied, setCopied] = useState(false);

  const handleShare = async () => {
    const result = await shareCampusHiveLink({
      title,
      path: `/r/${encodeURIComponent(slug)}`,
    });
    if (result === "copied") {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <button
      type="button"
      onClick={handleShare}
      aria-label={`Share ${title}`}
      className="inline-flex items-center gap-2 rounded-full bg-surface-2 px-5 py-2.5 text-sm font-medium text-muted-foreground shadow-[inset_0_0_0_1px_var(--line)] transition-all hover:text-foreground cursor-pointer"
    >
      {copied ? (
        <>
          <Check className="h-4 w-4 text-emerald-500" />
          <span className="text-emerald-600 dark:text-emerald-300">Copied link</span>
        </>
      ) : (
        <>
          <Share2 className="h-4 w-4" />
          <span>Share</span>
        </>
      )}
    </button>
  );
}

interface ShareIconButtonProps {
  title: string;
  path: string;
  size?: "sm" | "md";
  className?: string;
}

export function ShareIconButton({
  title,
  path,
  size = "sm",
  className = "",
}: ShareIconButtonProps) {
  const [copied, setCopied] = useState(false);

  const handleClick = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const result = await shareCampusHiveLink({ title, path });
    if (result === "copied") {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  const dims = size === "md" ? "h-8 w-8" : "h-7 w-7";
  const iconDims = size === "md" ? "h-4 w-4" : "h-3.5 w-3.5";

  return (
    <button
      type="button"
      onClick={handleClick}
      title={copied ? "Link copied!" : `Share ${title}`}
      aria-label={`Share ${title}`}
      className={`inline-flex ${dims} items-center justify-center rounded-full bg-surface-2 text-muted-foreground transition-colors hover:text-foreground hover:bg-background cursor-pointer ${className}`}
    >
      {copied ? (
        <Check className={`${iconDims} text-emerald-500`} />
      ) : (
        <Forward className={iconDims} />
      )}
    </button>
  );
}
