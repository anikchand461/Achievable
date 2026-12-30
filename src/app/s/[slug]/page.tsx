import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { SHELVES, getShelfBySlug } from "@/data/shelves";
import { getResourcesByShelf } from "@/data/resources";
import { ResourceCard } from "@/components/ResourceCard";
import { ProgramsGrid } from "@/components/ProgramsGrid";
import { GoodFirstIssues } from "@/components/GoodFirstIssues";
import { PROGRAMS } from "@/data/events";

export function generateStaticParams() {
  return SHELVES.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const shelf = getShelfBySlug(slug);
  if (!shelf) return { title: "Shelf not found" };
  return {
    title: shelf.name,
    description: shelf.description,
  };
}

export default async function ShelfPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const shelf = getShelfBySlug(slug);
  if (!shelf) notFound();

  const items = getResourcesByShelf(shelf.slug);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-8">
      <div className="space-y-4">
        <Link
          href="/explore"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>All shelves</span>
        </Link>

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex rounded-full bg-surface-2 px-3 py-1 text-xs font-medium text-muted-foreground">
              {shelf.group} · {items.length}{" "}
              {items.length === 1 ? "pick" : "picks"}
            </div>
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              {shelf.name}
            </h1>
            <p className="text-base text-muted-foreground">{shelf.description}</p>
          </div>

          <Link
            href={`/explore?shelf=${shelf.slug}`}
            className="text-sm font-medium text-brand-text hover:underline"
          >
            Filter this shelf in Explore →
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((resource) => (
          <ResourceCard key={resource.slug} resource={resource} />
        ))}
      </div>

      {slug === "open-source-programs" && (
        <div className="space-y-8 pt-4">
          <div className="space-y-1">
            <h2 className="text-2xl font-semibold tracking-tight">
              Open-Source Programs &amp; Fellowships
            </h2>
            <p className="text-sm text-muted-foreground">
              Community cohorts and global fellowships with live cohort
              detection.
            </p>
          </div>
          <ProgramsGrid initialPrograms={PROGRAMS} />
          <GoodFirstIssues />
        </div>
      )}
    </div>
  );
}
