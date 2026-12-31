"use client";

import { useSyncExternalStore } from "react";
import { Smartphone } from "lucide-react";

const emptySubscribe = () => () => {};

function getIsAndroid(): boolean {
  if (typeof navigator === "undefined") return false;
  return /android/i.test(navigator.userAgent);
}

export function OpenInAppLink({ slug }: { slug: string }) {
  const isAndroid = useSyncExternalStore(
    emptySubscribe,
    getIsAndroid,
    () => false
  );

  if (!isAndroid) return null;

  const fallbackUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/r/${encodeURIComponent(slug)}`
      : `https://campushivee.vercel.app/r/${encodeURIComponent(slug)}`;

  const intentHref = `intent://r/${encodeURIComponent(
    slug
  )}#Intent;scheme=campushive;package=com.campushive.app;S.browser_fallback_url=${encodeURIComponent(
    fallbackUrl
  )};end`;

  return (
    <a
      href={intentHref}
      className="inline-flex items-center gap-2 rounded-full bg-surface-2 px-4 py-2.5 text-sm font-medium text-brand-text shadow-[inset_0_0_0_1px_var(--line)] transition-colors hover:bg-surface"
    >
      <Smartphone className="h-4 w-4" />
      <span>Open in App</span>
    </a>
  );
}
