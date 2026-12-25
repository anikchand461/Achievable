import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Clock, Compass, Users } from "lucide-react";
import { LEARNING_PATHS } from "@/data/paths";
import { getResourceBySlug } from "@/data/resources";
import { getShelfBySlug } from "@/data/shelves";

export const metadata: Metadata = {
  title: "Learning Paths",
  description:
    "Step-by-step roadmaps for CS foundations, full-stack building, AI engineering, and interviews.",
};

export default function PathsPage() {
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
          Not sure where to start? Follow a sequenced path built from
          Achievable&apos;s highest-rated resources.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {LEARNING_PATHS.map((path) => (
          <section
            key={path.slug}
            className="rounded-3xl bg-surface p-6 sm:p-7 shadow-[var(--shadow-card)] space-y-6"
          >
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <Users className="h-3.5 w-3.5" />
                  {path.audience}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" />
                  {path.duration}
                </span>
              </div>
              <h2 className="text-xl font-semibold tracking-tight">
                {path.title}
              </h2>
              <p className="text-sm text-muted-foreground">{path.subtitle}</p>
            </div>

            <div className="space-y-4">
              {path.steps.map((step) => {
                const shelf = getShelfBySlug(step.shelfSlug);
                return (
                  <div
                    key={step.stepTitle}
                    className="rounded-2xl bg-surface-2 p-4 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold text-foreground">
                        {step.stepTitle}
                      </h3>
                      {shelf && (
                        <Link
                          href={`/s/${shelf.slug}`}
                          className="text-[11.5px] font-medium text-brand-text hover:underline shrink-0"
                        >
                          {shelf.name} →
                        </Link>
                      )}
                    </div>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {step.description}
                    </p>
                    <div className="flex flex-wrap gap-2 pt-1">
                      {step.resourceSlugs.map((slug) => {
                        const res = getResourceBySlug(slug);
                        if (!res) return null;
                        return (
                          <Link
                            key={slug}
                            href={`/r/${res.slug}`}
                            className="inline-flex items-center gap-1 rounded-full bg-surface px-3 py-1 text-xs font-medium text-foreground shadow-[inset_0_0_0_1px_var(--line)] hover:text-brand-text"
                          >
                            <span>{res.title}</span>
                            <ArrowRight className="h-3 w-3 opacity-60" />
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
