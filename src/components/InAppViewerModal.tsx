"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowUpRight, ExternalLink, Globe, Loader2, Play, X } from "lucide-react";

const FRAME_BLOCKED_HOSTS = new Set([
  "dev.to",
  "github.com",
  "medium.com",
  "stackoverflow.com",
  "stackexchange.com",
  "leetcode.com",
  "geeksforgeeks.org",
  "linkedin.com",
  "twitter.com",
  "x.com",
  "reddit.com",
  "notion.so",
  "substack.com",
  "kaggle.com",
]);

function getHostname(rawUrl: string): string {
  try {
    return new URL(rawUrl).hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return "";
  }
}

function isKnownFrameBlocked(rawUrl: string): boolean {
  const host = getHostname(rawUrl);
  if (!host) return false;
  if (FRAME_BLOCKED_HOSTS.has(host)) return true;
  for (const blocked of FRAME_BLOCKED_HOSTS) {
    if (host.endsWith(`.${blocked}`)) return true;
  }
  return false;
}

interface InAppViewerModalProps {
  open: boolean;
  title: string;
  subtitle?: string;
  url: string;
  officialUrl?: string;
  isVideo?: boolean;
  onClose: () => void;
}

/**
 * Converts common share URLs (like Google Drive /view or /open?id=...)
 * into iframe-friendly /preview embed URLs while preserving the original
 * URL for "Open Official Tab".
 */
function toEmbedUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.hostname === "drive.google.com") {
      const fileMatch = parsed.pathname.match(/\/file\/d\/([^/]+)/);
      if (fileMatch?.[1]) {
        return `https://drive.google.com/file/d/${fileMatch[1]}/preview`;
      }
      const idParam = parsed.searchParams.get("id");
      if (idParam && (parsed.pathname === "/open" || parsed.pathname === "/uc")) {
        return `https://drive.google.com/file/d/${idParam}/preview`;
      }
      const folderMatch = parsed.pathname.match(/\/drive(?:\/u\/\d+)?\/folders\/([^/?]+)/);
      if (folderMatch?.[1]) {
        return `https://drive.google.com/embeddedfolderview?id=${folderMatch[1]}#list`;
      }
    }
    if (parsed.hostname === "docs.google.com") {
      const docMatch = parsed.pathname.match(/^\/(document|spreadsheets|presentation)\/d\/([^/]+)/);
      if (docMatch?.[1] && docMatch?.[2]) {
        return `https://docs.google.com/${docMatch[1]}/d/${docMatch[2]}/preview`;
      }
      return rawUrl;
    }
    // Convert GitHub /blob/.../*.pdf to raw.githubusercontent.com + local /api/pdf inline viewer
    if (
      (parsed.hostname === "github.com" || parsed.hostname === "www.github.com") &&
      /\.pdf$/i.test(parsed.pathname)
    ) {
      const ghMatch = parsed.pathname.match(/^\/([^/]+)\/([^/]+)\/blob\/(.+)$/);
      if (ghMatch?.[1] && ghMatch?.[2] && ghMatch?.[3]) {
        const rawPdf = `https://raw.githubusercontent.com/${ghMatch[1]}/${ghMatch[2]}/${ghMatch[3]}`;
        return `/api/pdf?url=${encodeURIComponent(rawPdf)}`;
      }
    }
    // Proxy external direct .pdf links through /api/pdf for reliable inline iframe rendering
    if (
      /\.pdf$/i.test(parsed.pathname) &&
      parsed.hostname !== "localhost" &&
      parsed.hostname !== "127.0.0.1"
    ) {
      return `/api/pdf?url=${encodeURIComponent(rawUrl)}`;
    }
  } catch {
    // keep original URL
  }
  return rawUrl;
}

/**
 * Renders an embedded in-app iframe viewer (or masked CampusHive video player)
 * with an explicit button to open the external link.
 */
export function InAppViewerModal({
  open,
  title,
  subtitle,
  url,
  officialUrl,
  isVideo = false,
  onClose,
}: InAppViewerModalProps) {
  const externalHref = officialUrl ?? url;
  const embedSrc = isVideo ? url : toEmbedUrl(url);
  const frameBlocked = !isVideo && isKnownFrameBlocked(embedSrc);
  const hostLabel = getHostname(externalHref) || "this site";
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const [timedOutSrc, setTimedOutSrc] = useState<string | null>(null);
  const loaded = loadedSrc === embedSrc;
  const timedOut = timedOutSrc === embedSrc;

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (!open || frameBlocked || loaded) return;
    const timer = window.setTimeout(() => {
      setTimedOutSrc(embedSrc);
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [open, frameBlocked, loaded, embedSrc]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex h-[90dvh] sm:h-[86vh] w-full max-w-5xl flex-col rounded-2xl sm:rounded-3xl border border-line bg-surface p-3.5 sm:p-5 shadow-[var(--shadow-lift)] space-y-3"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-0.5">
            {isVideo ? (
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-text">
                <Play className="h-3 w-3 fill-current" />
                <span>CampusHive Player{subtitle ? ` · ${subtitle}` : ""}</span>
              </div>
            ) : (
              subtitle && (
                <div className="truncate text-xs font-medium text-brand-text">
                  {subtitle}
                </div>
              )
            )}
            <h2 className="truncate text-base sm:text-lg font-semibold text-foreground">
              {title}
            </h2>
            {!isVideo && (
              <div className="inline-flex max-w-full items-center gap-1.5 text-[11px] font-mono text-muted-foreground">
                <Globe className="h-3 w-3 shrink-0 text-indigo-500 dark:text-indigo-400" />
                <span className="truncate">{externalHref}</span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href={externalHref}
              target="_blank"
              rel="noopener noreferrer"
              className={
                isVideo
                  ? "inline-flex items-center gap-1 rounded-full border border-line bg-surface-2 px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
                  : "inline-flex items-center gap-1.5 rounded-full bg-primary px-3.5 py-1.5 text-xs font-medium text-primary-foreground hover:opacity-95 transition-opacity"
              }
            >
              <span>{isVideo ? "Open externally" : "Open Official Tab"}</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close viewer"
              className="rounded-full border border-line bg-surface-2 p-1.5 text-muted-foreground hover:text-foreground cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {frameBlocked ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 rounded-2xl border border-line bg-surface-2 p-6 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-background shadow-sm ring-1 ring-line">
              <ExternalLink className="h-5 w-5 text-brand-text" />
            </div>
            <div className="max-w-md space-y-1.5">
              <h3 className="text-base font-semibold text-foreground">
                {hostLabel} blocks embedded previews
              </h3>
              <p className="text-sm text-muted-foreground">
                For security, {hostLabel} doesn&apos;t allow other websites to
                embed its pages in an iframe. Open it directly in a new tab.
              </p>
            </div>
            <a
              href={externalHref}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-hive px-5 py-2.5 text-sm"
            >
              <span>Open Official Tab</span>
              <ArrowUpRight className="h-4 w-4" />
            </a>
          </div>
        ) : (
          <div
            className={`relative flex-1 overflow-hidden rounded-2xl border border-line ${
              isVideo ? "bg-black" : "bg-surface-2"
            }`}
          >
            {!loaded && (
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2.5 text-center">
                <Loader2 className="h-6 w-6 animate-spin text-brand-text" />
                <p className="text-xs font-medium text-muted-foreground">
                  Loading preview…
                </p>
              </div>
            )}

            <iframe
              src={embedSrc}
              title={title}
              onLoad={() => setLoadedSrc(embedSrc)}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              className={`h-full w-full transition-opacity duration-200 ${
                loaded ? "opacity-100" : "opacity-0"
              }`}
            />

            {!loaded && timedOut && (
              <div className="absolute inset-x-4 bottom-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-surface/95 px-4 py-2.5 text-xs shadow-lg backdrop-blur-md">
                <span className="text-muted-foreground">
                  Taking a while or blocked by {hostLabel}?
                </span>
                <a
                  href={externalHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-brand-text hover:underline"
                >
                  <span>Open Official Tab</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              </div>
            )}
          </div>
        )}

        {!isVideo && (
          <p className="text-center text-[11px] text-muted-foreground">
            Viewing inside CampusHive. If a site restricts embedded framing, use{" "}
            <a
              href={externalHref}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-brand-text hover:underline"
            >
              Open Official Tab
            </a>{" "}
            above.
          </p>
        )}
      </div>
    </div>,
    document.body
  );
}
