import type { Metadata } from "next";
import Link from "next/link";
import { getThisWeekResources } from "@/data/resources";
import { ResourceCard } from "@/components/ResourceCard";

export const metadata: Metadata = {
  title: "This week",
  description: "Every new resource added to Achievable this week.",
};

export default function ThisWeekPage() {
  const picks = getThisWeekResources();

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            This week
          </h1>
          <p className="max-w-2xl text-base text-muted-foreground">
            Freshly reviewed courses, papers, and tools added to Achievable this
            week.
          </p>
        </div>
        <Link
          href="/submit"
          className="text-sm font-medium text-brand-text hover:underline"
        >
          Suggest a pick →
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {picks.map((resource) => (
          <ResourceCard key={resource.slug} resource={resource} />
        ))}
      </div>
    </div>
  );
}
