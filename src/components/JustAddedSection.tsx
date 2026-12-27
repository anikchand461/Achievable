"use client";

import Link from "next/link";
import type { Resource } from "@/data/resources";
import { ResourceCard } from "@/components/ResourceCard";
import { UnlockMoreCard } from "@/components/UnlockMoreCard";
import { useSession } from "@/components/AuthProvider";

export function JustAddedSection({ resources }: { resources: Resource[] }) {
  const { status } = useSession();
  const isAuthenticated = status === "authenticated";
  const visible = isAuthenticated ? resources : resources.slice(0, 2);
  const hiddenCount = Math.max(0, resources.length - visible.length);

  return (
    <section className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-[-0.02em] sm:text-3xl">
            Just added
          </h2>
          <p className="mt-1.5 text-sm text-muted-foreground">
            {isAuthenticated
              ? "Fresh picks reviewed and shelved this week."
              : "Preview 2 fresh picks from this week — sign in to unlock all weekly releases."}
          </p>
        </div>
        <Link
          href={isAuthenticated ? "/this-week" : "/login?next=%2Fthis-week"}
          className="text-sm font-medium text-brand-text hover:underline shrink-0"
        >
          This week →
        </Link>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        {visible.map((resource) => (
          <ResourceCard key={resource.slug} resource={resource} />
        ))}
      </div>

      {!isAuthenticated && hiddenCount > 0 && (
        <UnlockMoreCard
          compact
          title={`+${hiddenCount} more fresh picks this week`}
          description="Sign in with Google to view all weekly resource drops, full notes, and save picks to your library."
          nextPath="/this-week"
        />
      )}
    </section>
  );
}
