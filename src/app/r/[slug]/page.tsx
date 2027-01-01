import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, CheckCircle2 } from "lucide-react";
import {
  RESOURCES,
  type PricingTier,
  type Resource,
  type ResourceType,
  getResourceBySlug,
  getResourcesByShelf,
} from "@/data/resources";
import { getShelfBySlug } from "@/data/shelves";
import resourceThumbnails from "@/data/resource-thumbnails.json";
import { type StoredSubmission } from "@/lib/submissions-store";
import { getBackendUrl } from "@/lib/backend";

export const instant = false;
import { SaveButton } from "@/components/SaveButton";
import { ShareButton } from "@/components/ShareButton";
import { OpenInAppLink } from "@/components/OpenInAppLink";
import { ResourceCard } from "@/components/ResourceCard";
import { ResourcePreviewSvg } from "@/components/ResourcePreviewSvg";
import { CourseStudyTracker } from "@/components/CourseStudyTracker";
import { LectureWorkspace } from "@/components/LectureWorkspace";
import { PyqExplorer } from "@/components/PyqExplorer";
import { ClosePageButton } from "@/components/ClosePageButton";
import { ResourceReviews } from "@/components/ResourceReviews";

async function resolveResource(
  slug: string,
  cached = false
): Promise<{ resource: Resource; addedBy: string } | undefined> {
  const staticRes = getResourceBySlug(slug);
  if (staticRes) return { resource: staticRes, addedBy: "CampusHive" };
  if (!slug.startsWith("sub-")) return undefined;

  const targetId = slug.slice(4);
  let sub: StoredSubmission | undefined;
  try {
    const res = await fetch(
      `${getBackendUrl()}/api/submissions/public/${encodeURIComponent(targetId)}`,
      cached
        ? { next: { revalidate: 30 }, signal: AbortSignal.timeout(12000) }
        : { cache: "no-store", signal: AbortSignal.timeout(12000) }
    );
    if (res.ok) {
      const data = (await res.json()) as { submission?: StoredSubmission };
      if (data.submission && data.submission.status === "approved") {
        sub = data.submission;
      }
    }
  } catch {
    // Backend unreachable or timed out
  }
  if (!sub) return undefined;

  let domain = sub.url;
  try {
    domain = new URL(sub.url).hostname.replace(/^www\./, "");
  } catch {
    // keep raw
  }

  return {
    resource: {
      slug: `sub-${sub.id}`,
      title: sub.title,
      url: sub.url,
      domain,
      shelf: sub.shelf,
      type: (sub.type as ResourceType) || "Course",
      pricing: (sub.pricing as PricingTier) || "Free",
      summary: sub.note || "Community-submitted resource approved by review.",
      review: sub.note || "Community contribution reviewed and published to Explore.",
      score: 8,
      tags: ["Community Pick"],
      addedAt: sub.createdAt,
      thumbnailUrl: sub.thumbnailUrl ?? undefined,
    },
    addedBy: sub.submittedBy || "Community",
  };
}

export function generateStaticParams() {
  return RESOURCES.map((r) => ({ slug: r.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const resolved = await resolveResource(slug, true);
  if (!resolved) return { title: "Resource" };

  const thumbMap = resourceThumbnails as Record<string, string | undefined>;
  const rawThumb = resolved.resource.thumbnailUrl || thumbMap[resolved.resource.slug];
  const validThumb =
    rawThumb &&
    (rawThumb.startsWith("/") ||
      rawThumb.startsWith("https://") ||
      rawThumb.startsWith("http://"))
      ? rawThumb
      : undefined;

  const images = validThumb
    ? [validThumb, "/opengraph-image"]
    : ["/opengraph-image"];

  return {
    title: resolved.resource.title,
    description: resolved.resource.summary,
    openGraph: {
      type: "article",
      title: resolved.resource.title,
      description: resolved.resource.summary,
      images,
    },
    twitter: {
      card: "summary_large_image",
      title: resolved.resource.title,
      description: resolved.resource.summary,
      images,
    },
  };
}

export default async function ResourceDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl px-4 py-16 text-center text-sm text-muted-foreground">
          Loading resource…
        </div>
      }
    >
      <ResourceDetailContent slug={slug} />
    </Suspense>
  );
}

async function ResourceDetailContent({ slug }: { slug: string }) {
  const resolved = await resolveResource(slug, false);
  if (!resolved) notFound();
  const { resource, addedBy } = resolved;

  const shelf = getShelfBySlug(resource.shelf);
  const related = getResourcesByShelf(resource.shelf)
    .filter((r) => r.slug !== resource.slug)
    .slice(0, 3);

  return (
    <div
      className={`mx-auto px-4 py-10 sm:px-6 space-y-12 ${
        resource.embedPlaylistId ||
        (resource.playlists && resource.playlists.length > 0) ||
        resource.slug === "makaut-pyq-archive"
          ? "max-w-7xl"
          : "max-w-4xl"
      }`}
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <Link href="/" className="hover:text-foreground">
            Home
          </Link>
          <span>/</span>
          {shelf && (
            <>
              <Link href={`/s/${shelf.slug}`} className="hover:text-foreground">
                {shelf.name}
              </Link>
              <span>/</span>
            </>
          )}
          <span className="text-foreground font-medium truncate">
            {resource.title}
          </span>
        </div>

        <div className="rounded-3xl bg-surface p-6 sm:p-9 shadow-[var(--shadow-card)] space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-full bg-surface-2 px-3 py-1 font-mono text-muted-foreground">
                {resource.domain}
              </span>
              <span className="rounded-full bg-surface-2 px-3 py-1 font-medium text-muted-foreground">
                {resource.type}
              </span>
              <span className="rounded-full bg-emerald-500/10 px-3 py-1 font-medium text-emerald-700 dark:text-emerald-300">
                {resource.pricing}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <div className="rounded-full bg-honey-soft px-3.5 py-1 font-mono text-xs font-semibold text-honey-text">
                Quality score: {resource.score}/9
              </div>
              <ClosePageButton
                fallbackHref={resource.shelf === "hit-makaut" ? "/campus" : "/explore"}
              />
            </div>
          </div>

          <div className="space-y-3">
            <h1 className="text-2xl font-semibold tracking-tight sm:text-4xl">
              {resource.title}
            </h1>
            <p className="text-base leading-relaxed text-muted-foreground">
              {resource.summary}
            </p>
          </div>

          {resource.embedPlaylistId || (resource.playlists && resource.playlists.length > 0) ? (
            <LectureWorkspace
              playlistId={resource.embedPlaylistId}
              title={resource.title}
              playlists={resource.playlists}
            />
          ) : resource.slug === "makaut-pyq-archive" ? (
            <PyqExplorer defaultScope="makaut" lockedScope="makaut" />
          ) : (
            <ResourcePreviewSvg
              shelf={resource.shelf}
              type={resource.type}
              slug={resource.slug}
              domain={resource.domain}
              title={resource.title}
              url={resource.url}
              thumbnailUrl={resource.thumbnailUrl}
              className="h-56 w-full sm:h-64"
            />
          )}

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <a
              href={resource.url}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-hive px-5 py-2.5 text-sm"
            >
              <span>Visit resource</span>
              <ArrowUpRight className="h-4 w-4" />
            </a>
            <SaveButton slug={resource.slug} title={resource.title} />
            <ShareButton slug={resource.slug} title={resource.title} />
            <OpenInAppLink slug={resource.slug} />
          </div>

          <CourseStudyTracker
            slug={resource.slug}
            totalLectures={resource.totalLectures}
          />

          <div className="border-t border-line pt-6 space-y-5">
            <div className="space-y-2">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-faint">
                Why it made the shelf
              </h2>
              <p className="text-[15px] leading-relaxed text-foreground">
                {resource.review}
              </p>
            </div>

            <div className="rounded-2xl bg-surface-2 p-4 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold uppercase tracking-wider text-faint">
                  9-point rubric breakdown
                </span>
                <span className="font-mono font-semibold text-foreground">
                  {resource.score}/9
                </span>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                {[
                  {
                    label: "Depth",
                    val: Math.min(3, Math.ceil(resource.score / 3)),
                  },
                  {
                    label: "Clarity",
                    val: Math.min(3, Math.floor((resource.score + 1) / 3)),
                  },
                  {
                    label: "Practicality",
                    val: Math.max(
                      1,
                      resource.score -
                        Math.min(3, Math.ceil(resource.score / 3)) -
                        Math.min(3, Math.floor((resource.score + 1) / 3))
                    ),
                  },
                ].map((metric) => (
                  <div key={metric.label} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">{metric.label}</span>
                      <span className="font-mono text-foreground">{metric.val}/3</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-background">
                      <div
                        className="h-full rounded-full bg-brand"
                        style={{ width: `${(metric.val / 3) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
              {resource.pricing !== "Free" && (
                <p className="text-xs text-muted-foreground pt-1 border-t border-line">
                  <strong className="text-foreground">Access note:</strong>{" "}
                  {resource.pricing === "Freemium"
                    ? "Includes a genuinely useful free tier; paid upgrade is optional."
                    : "Paid resource — included because its depth and craft justify the cost."}
                </p>
              )}
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              {resource.tags.map((tag) => (
                <Link
                  key={tag}
                  href={`/explore?q=${encodeURIComponent(tag)}`}
                  className="rounded-full bg-surface-2 px-3 py-1 text-xs font-medium text-muted-foreground hover:text-foreground"
                >
                  #{tag}
                </Link>
              ))}
            </div>
          </div>

          <div className="grid gap-3 rounded-2xl bg-surface-2 p-4 sm:grid-cols-3 text-xs text-muted-foreground">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
              <span>Reviewed for signal over noise</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
              <span>Pricing verified ({resource.pricing})</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
              <span>Added {resource.addedAt} by {addedBy}</span>
            </div>
          </div>
        </div>
      </div>

      <ResourceReviews slug={resource.slug} />

      {related.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">
              More on {shelf?.name ?? "this shelf"}
            </h2>
            {shelf && (
              <Link
                href={`/s/${shelf.slug}`}
                className="text-sm font-medium text-brand-text hover:underline"
              >
                View shelf →
              </Link>
            )}
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            {related.map((item) => (
              <ResourceCard key={item.slug} resource={item} />
            ))}
          </div>
        </section>
      )}

      <div>
        <Link
          href="/explore"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Explore</span>
        </Link>
      </div>
    </div>
  );
}
