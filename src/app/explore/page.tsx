import type { Metadata } from "next";
import { Suspense } from "react";
import { ExploreClient } from "@/components/ExploreClient";

export const metadata: Metadata = {
  title: "Explore every resource",
  description:
    "Search and filter every hand-picked course, tool, book, sheet, and article on Achievable.",
};

export default function ExplorePage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Explore
        </h1>
        <p className="max-w-2xl text-base text-muted-foreground">
          Everything in Achievable. Search and filter by shelf, format, or
          pricing tier (Free, Freemium, and Paid).
        </p>
      </div>

      <Suspense
        fallback={
          <div className="rounded-2xl bg-surface p-8 text-sm text-muted-foreground">
            Loading resources...
          </div>
        }
      >
        <ExploreClient />
      </Suspense>
    </div>
  );
}
