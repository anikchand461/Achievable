"use client";

import { useSyncExternalStore } from "react";
import { Smartphone } from "lucide-react";

const emptySubscribe = () => () => {};

function getIsAndroid(): boolean {
  if (typeof navigator === "undefined") return false;
  return /android/i.test(navigator.userAgent);
}

function getCurrentPath(): string {
  if (typeof window === "undefined") return "/";
  return `${window.location.pathname}${window.location.search}` || "/";
}

function buildIntentHref(targetPath: string): string {
  const normalized = targetPath.startsWith("/") ? targetPath : `/${targetPath}`;
  const intentPath = normalized.replace(/^\/+/, "");
  const fallbackUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}${normalized}`
      : `https://campushivee.vercel.app${normalized}`;

  return `intent://${intentPath}#Intent;scheme=campushive;package=com.campushive.app;S.browser_fallback_url=${encodeURIComponent(
    fallbackUrl
  )};end`;
}

export function OpenInAppLink({
  slug,
  path,
  compact = false,
}: {
  slug?: string;
  path?: string;
  compact?: boolean;
}) {
  const isAndroid = useSyncExternalStore(
    emptySubscribe,
    getIsAndroid,
    () => false
  );
  const currentPath = useSyncExternalStore(
    emptySubscribe,
    getCurrentPath,
    () => "/"
  );

  if (!isAndroid) return null;

  const targetPath =
    path ?? (slug ? `/r/${encodeURIComponent(slug)}` : currentPath);
  const intentHref = buildIntentHref(targetPath);

  return (
    <a
      href={intentHref}
      className={
        compact
          ? "inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-3 py-1.5 text-xs font-semibold text-brand-text shadow-[inset_0_0_0_1px_var(--line)] transition-colors hover:opacity-90"
          : "inline-flex items-center gap-2 rounded-full bg-surface-2 px-4 py-2.5 text-sm font-medium text-brand-text shadow-[inset_0_0_0_1px_var(--line)] transition-colors hover:bg-surface"
      }
    >
      <Smartphone className={compact ? "h-3.5 w-3.5" : "h-4 w-4"} />
      <span>Open in App</span>
    </a>
  );
}

export function OpenInAppBanner({ pathname }: { pathname: string }) {
  const isAndroid = useSyncExternalStore(
    emptySubscribe,
    getIsAndroid,
    () => false
  );

  if (!isAndroid || pathname === "/login" || pathname.startsWith("/download")) {
    return null;
  }

  return (
    <div className="flex items-center justify-between gap-3 border-b border-line bg-surface-2/60 px-4 py-2 sm:px-7">
      <span className="truncate text-xs text-muted-foreground">
        Have the Android app?
      </span>
      <OpenInAppLink compact />
    </div>
  );
}
