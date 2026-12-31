"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Bookmark, Eye, Globe, Lock, Star, Trash2, X } from "lucide-react";
import { Resource } from "@/data/resources";
import { getShelfBySlug } from "@/data/shelves";
import { useSaved } from "./SavedProvider";
import { useHiddenItems } from "./HiddenItemsProvider";
import { useSession } from "./AuthProvider";
import { ResourcePreviewSvg } from "./ResourcePreviewSvg";
import { InAppViewerModal } from "./InAppViewerModal";
import { ConfirmDialog } from "./ConfirmDialog";
import { ResourceReviews } from "./ResourceReviews";
import { ShareIconButton } from "./ShareButton";

const PRICING_STYLES: Record<Resource["pricing"], string> = {
  Free: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 ring-1 ring-emerald-500/20",
  Freemium: "bg-sky-500/12 text-sky-700 dark:text-sky-300 ring-1 ring-sky-500/20",
  Paid: "bg-amber-500/12 text-amber-800 dark:text-amber-300 ring-1 ring-amber-500/20",
};

export function ResourceCard({
  resource,
  openInsideByDefault = false,
}: {
  resource: Resource;
  openInsideByDefault?: boolean;
}) {
  const { isSaved, toggleSave } = useSaved();
  const { hiddenResourceSlugs, hideItem } = useHiddenItems();
  const { data: session, status } = useSession();
  const isAuthenticated = status === "authenticated";
  const isOwner = Boolean(session?.user?.isOwner);
  const loginHref = `/login?next=${encodeURIComponent(`/r/${resource.slug}`)}`;
  const [previewOpen, setPreviewOpen] = useState(false);
  const [viewerOpen, setViewerOpen] = useState(false);
  const [confirmRemoveOpen, setConfirmRemoveOpen] = useState(false);
  const [removing, setRemoving] = useState(false);

  useEffect(() => {
    if (!previewOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPreviewOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [previewOpen]);
  const saved = isSaved(resource.slug);
  const shelf = getShelfBySlug(resource.shelf);
  const cleanDomain = resource.domain.replace(/^www\./, "");
  const domainInitial = cleanDomain.slice(0, 1).toUpperCase();
  const [failedDomainLogo, setFailedDomainLogo] = useState<string | null>(null);
  const showDomainLogo = Boolean(cleanDomain) && failedDomainLogo !== cleanDomain;

  const depthScore = Math.min(3, Math.ceil(resource.score / 3));
  const clarityScore = Math.min(3, Math.floor((resource.score + 1) / 3));
  const practicalScore = Math.max(1, resource.score - depthScore - clarityScore);

  if (hiddenResourceSlugs.has(resource.slug)) {
    return null;
  }

  const handleRemoveResource = async () => {
    setRemoving(true);
    try {
      await hideItem("resource", resource.slug);
      setConfirmRemoveOpen(false);
    } finally {
      setRemoving(false);
    }
  };

  return (
    <>
      <article className="card-surface group relative flex min-w-0 flex-col justify-between overflow-hidden rounded-2xl p-5 sm:p-6">
        <div className="min-w-0">
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            aria-label={`Open preview for ${resource.title}`}
            className="relative mb-4 block w-full text-left cursor-pointer"
          >
            <ResourcePreviewSvg
              shelf={resource.shelf}
              type={resource.type}
              slug={resource.slug}
              domain={resource.domain}
              title={resource.title}
              url={resource.url}
              thumbnailUrl={resource.thumbnailUrl}
              className="h-32 w-full"
            />
            <span className="pointer-events-none absolute right-2.5 bottom-2.5 inline-flex items-center gap-1 rounded-full border border-line bg-surface/90 px-2.5 py-1 text-[10.5px] font-medium text-foreground shadow-sm backdrop-blur-md transition-transform group-hover:scale-105">
              <Eye className="h-3 w-3 text-indigo-500 dark:text-indigo-400" />
              <span>Preview</span>
            </span>
          </button>

          <div className="mb-3 flex min-w-0 items-center justify-between gap-3 text-xs text-faint">
            {isAuthenticated ? (
              <a
                href={resource.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-w-0 items-center gap-2 font-mono truncate hover:text-foreground transition-colors"
              >
                <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center overflow-hidden rounded-md bg-surface-2 font-sans text-[10px] font-semibold text-muted-foreground ring-1 ring-line">
                  {showDomainLogo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={`https://www.google.com/s2/favicons?domain=${encodeURIComponent(cleanDomain)}&sz=32`}
                      alt=""
                      width={14}
                      height={14}
                      onError={() => setFailedDomainLogo(cleanDomain)}
                      className="h-3.5 w-3.5 rounded-sm object-contain"
                    />
                  ) : (
                    domainInitial
                  )}
                </span>
                <span className="truncate">{resource.domain}</span>
                <ArrowUpRight className="h-3 w-3 shrink-0 opacity-50 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </a>
            ) : (
              <Link
                href={loginHref}
                className="inline-flex min-w-0 items-center gap-2 font-mono truncate hover:text-foreground transition-colors"
              >
                <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center overflow-hidden rounded-md bg-surface-2 font-sans text-[10px] font-semibold text-muted-foreground ring-1 ring-line">
                  {showDomainLogo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={`https://www.google.com/s2/favicons?domain=${encodeURIComponent(cleanDomain)}&sz=32`}
                      alt=""
                      width={14}
                      height={14}
                      onError={() => setFailedDomainLogo(cleanDomain)}
                      className="h-3.5 w-3.5 rounded-sm object-contain"
                    />
                  ) : (
                    domainInitial
                  )}
                </span>
                <span className="truncate">{resource.domain}</span>
                <Lock className="h-3 w-3 shrink-0 opacity-60" />
              </Link>
            )}

            <div className="flex items-center gap-1.5 shrink-0">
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
              <ShareIconButton
                title={resource.title}
                path={`/r/${encodeURIComponent(resource.slug)}`}
              />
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
            <Link href={isAuthenticated ? `/r/${resource.slug}` : loginHref}>
              {resource.title}
            </Link>
          </h3>

          <p className="mt-2 text-[13.5px] leading-relaxed text-muted-foreground line-clamp-3">
            {resource.summary}
          </p>
        </div>

        <div className="mt-5 flex items-center justify-between gap-2 border-t border-line pt-3.5 text-xs">
          <Link
            href={isAuthenticated ? `/r/${resource.slug}` : loginHref}
            className="inline-flex items-center gap-1 font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            <span>Read review</span>
            <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
          </Link>

          <div className="flex flex-wrap items-center gap-2.5">
            {isOwner && (
              <button
                type="button"
                onClick={() => setConfirmRemoveOpen(true)}
                title={`Remove ${resource.title}`}
                aria-label={`Remove ${resource.title}`}
                className="inline-flex items-center gap-1 rounded-full border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-[11px] font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 transition-colors cursor-pointer"
              >
                <Trash2 className="h-3 w-3" />
                <span>Remove</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setPreviewOpen(true)}
              className="inline-flex items-center gap-1 rounded-full border border-line bg-surface-2 px-2.5 py-1 text-[11px] font-medium text-foreground hover:border-indigo-500/40 transition-colors cursor-pointer"
            >
              <Eye className="h-3 w-3 text-indigo-500 dark:text-indigo-400" />
              <span>Preview</span>
            </button>
            {!isAuthenticated ? (
              <Link
                href={loginHref}
                className="inline-flex items-center gap-1 font-medium text-brand-text hover:underline"
              >
                <Lock className="h-3 w-3" />
                <span>Sign in to open</span>
              </Link>
            ) : resource.embedPlaylistId ||
            (resource.playlists && resource.playlists.length > 0) ||
            resource.slug === "makaut-pyq-archive" ? (
              <Link
                href={`/r/${resource.slug}`}
                className="inline-flex items-center gap-1 font-medium text-brand-text hover:underline"
              >
                <span>Open</span>
                <ArrowRight className="h-3 w-3" />
              </Link>
            ) : openInsideByDefault ? (
              <button
                type="button"
                onClick={() => setViewerOpen(true)}
                className="inline-flex items-center gap-1 font-medium text-brand-text hover:underline cursor-pointer"
              >
                <span>Open</span>
                <ArrowRight className="h-3 w-3" />
              </button>
            ) : (
              <a
                href={resource.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-brand-text hover:underline"
              >
                <span>Open</span>
                <ArrowUpRight className="h-3 w-3" />
              </a>
            )}
          </div>
        </div>
      </article>

      <InAppViewerModal
        open={viewerOpen}
        title={resource.title}
        subtitle={`${resource.domain} · ${resource.type}`}
        url={resource.url}
        onClose={() => setViewerOpen(false)}
      />

      <ConfirmDialog
        open={confirmRemoveOpen}
        title="Remove resource?"
        description={`Are you sure you want to remove "${resource.title}"? You can restore it later from the Admin Console.`}
        confirmLabel="Yes, remove"
        busy={removing}
        onConfirm={handleRemoveResource}
        onCancel={() => setConfirmRemoveOpen(false)}
      />

      {previewOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Preview ${resource.title}`}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
            onClick={() => setPreviewOpen(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="animate-pop-in w-full max-w-xl overflow-hidden rounded-3xl border border-line bg-surface shadow-[var(--shadow-lift)]"
            >
              {/* Browser Preview Frame Header */}
              <div className="flex items-center justify-between gap-3 border-b border-line bg-surface-2/80 px-5 py-3">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-500/75" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-500/75" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500/75" />
                  <span className="ml-2 inline-flex items-center gap-1.5 truncate rounded-full border border-line bg-background/80 px-3 py-0.5 font-mono text-[11px] text-muted-foreground">
                    <Globe className="h-3 w-3 text-indigo-500 dark:text-indigo-400 shrink-0" />
                    <span className="truncate">{resource.url}</span>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewOpen(false)}
                  aria-label="Close preview"
                  className="rounded-full border border-line p-1.5 text-muted-foreground hover:text-foreground cursor-pointer shrink-0"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="p-4 sm:p-6 space-y-5 max-h-[88dvh] overflow-y-auto">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    {shelf && <span className="font-medium text-foreground">{shelf.name}</span>}
                    <span>·</span>
                    <span>{resource.type}</span>
                    <span>·</span>
                    <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${PRICING_STYLES[resource.pricing]}`}>
                      {resource.pricing}
                    </span>
                  </div>
                  <h2 className="text-xl font-semibold tracking-tight text-foreground">
                    {resource.title}
                  </h2>
                </div>

                <ResourcePreviewSvg
                  shelf={resource.shelf}
                  type={resource.type}
                  slug={resource.slug}
                  domain={resource.domain}
                  title={resource.title}
                  url={resource.url}
                  thumbnailUrl={resource.thumbnailUrl}
                  className="h-48 w-full"
                />

                {/* 9-Point Rubric Breakdown */}
                <div className="rounded-2xl border border-line bg-background/70 p-4 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold uppercase tracking-wider text-faint">
                      Quality Rubric
                    </span>
                    <span className="font-mono font-semibold text-indigo-600 dark:text-indigo-300">
                      {resource.score}/9
                    </span>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-3">
                    {[
                      { label: "Depth", val: depthScore },
                      { label: "Clarity", val: clarityScore },
                      { label: "Practicality", val: practicalScore },
                    ].map((m) => (
                      <div key={m.label} className="space-y-1">
                        <div className="flex justify-between text-[11px] text-muted-foreground">
                          <span>{m.label}</span>
                          <span className="font-mono text-foreground">{m.val}/3</span>
                        </div>
                        <div className="h-1.5 overflow-hidden rounded-full bg-surface-2">
                          <div
                            style={{ width: `${(m.val / 3) * 100}%` }}
                            className="h-full rounded-full bg-indigo-500"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-xs font-semibold uppercase tracking-wider text-faint">
                    Editorial Review
                  </div>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {resource.review || resource.summary}
                  </p>
                </div>

                {resource.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {resource.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full border border-line bg-surface-2 px-2.5 py-0.5 text-[11px] text-muted-foreground"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}

                <ResourceReviews slug={resource.slug} compact />

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                  <Link
                    href={isAuthenticated ? `/r/${resource.slug}` : loginHref}
                    onClick={() => setPreviewOpen(false)}
                    className="text-xs font-medium text-muted-foreground hover:text-foreground"
                  >
                    {isAuthenticated ? "Open full page →" : "Sign in to open →"}
                  </Link>
                  <div className="flex items-center gap-2">
                    <ShareIconButton
                      title={resource.title}
                      path={`/r/${encodeURIComponent(resource.slug)}`}
                      size="md"
                    />
                    <button
                      type="button"
                      onClick={() => toggleSave(resource.slug)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface-2 px-3.5 py-2 text-xs font-medium text-foreground hover:bg-background cursor-pointer"
                    >
                      <Bookmark className={`h-3.5 w-3.5 ${saved ? "fill-current text-indigo-500" : ""}`} />
                      <span>{saved ? "Saved" : "Save"}</span>
                    </button>
                    {isAuthenticated ? (
                      <a
                        href={resource.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-hive px-5 py-2 text-xs"
                      >
                        <span>Visit resource</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </a>
                    ) : (
                      <Link
                        href={loginHref}
                        onClick={() => setPreviewOpen(false)}
                        className="btn-hive px-5 py-2 text-xs"
                      >
                        <Lock className="h-3.5 w-3.5" />
                        <span>Sign in to open</span>
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
