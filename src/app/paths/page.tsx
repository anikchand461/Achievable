import type { Metadata } from "next";
import { Compass } from "lucide-react";
import { LEARNING_PATHS } from "@/data/paths";
import { getResourceBySlug } from "@/data/resources";
import { getShelfBySlug } from "@/data/shelves";
import {
  PathsInteractiveClient,
  type EnrichedPath,
} from "@/components/PathsInteractiveClient";

export const metadata: Metadata = {
  title: "Learning Paths",
  description:
    "Step-by-step roadmaps for CS foundations, full-stack building, AI engineering, and interviews.",
};

export default function PathsPage() {
  const enrichedPaths: EnrichedPath[] = LEARNING_PATHS.map((path) => ({
    ...path,
    steps: path.steps.map((step) => ({
      stepTitle: step.stepTitle,
      description: step.description,
      shelfSlug: step.shelfSlug,
      shelfName: getShelfBySlug(step.shelfSlug)?.name,
      resources: step.resourceSlugs
        .map((slug) => getResourceBySlug(slug))
        .filter((r): r is NonNullable<typeof r> => Boolean(r))
        .map((r) => ({ slug: r.slug, title: r.title })),
    })),
  }));

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-10">
      <div className="space-y-3">
        <div className="inline-flex items-center gap-2 rounded-full bg-honey-soft px-3 py-1 text-xs font-medium text-honey-text">
          <Compass className="h-3.5 w-3.5" />
          <span>Guided roadmaps</span>
        </div>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Learning paths
        </h1>
        <p className="max-w-2xl text-base text-muted-foreground">
          Check off each step as you go—your progress stays saved so you can pick
          up right where you left off.
        </p>
      </div>

      <PathsInteractiveClient paths={enrichedPaths} />
    </div>
  );
}
