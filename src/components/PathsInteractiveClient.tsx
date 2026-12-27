"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Circle, Clock, Users } from "lucide-react";
import type { LearningPath } from "@/data/paths";
import { useSession } from "@/components/AuthProvider";

export interface EnrichedPathStep {
  stepTitle: string;
  description: string;
  shelfName?: string;
  shelfSlug: string;
  resources: { slug: string; title: string }[];
}

export interface EnrichedPath extends Omit<LearningPath, "steps"> {
  steps: EnrichedPathStep[];
}

const STORAGE_KEY = "campushive-paths-progress";

export function PathsInteractiveClient({ paths }: { paths: EnrichedPath[] }) {
  const { data: session } = useSession();
  const [doneIds, setDoneIds] = useState<string[]>([]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) setDoneIds(JSON.parse(raw));
    } catch {
      // ignore storage errors
    }
  }, []);

  const toggleStep = (id: string) => {
    if (!session?.user) {
      const nextPath = `${window.location.pathname}${window.location.search}`;
      const loginUrl = new URL("/login", window.location.origin);
      if (nextPath && nextPath !== "/login") {
        loginUrl.searchParams.set("next", nextPath);
      }
      window.location.assign(loginUrl.toString());
      return;
    }
    setDoneIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {paths.map((path) => {
        const totalSteps = path.steps.length;
        const completedCount = path.steps.filter((s) =>
          doneIds.includes(`${path.slug}::${s.stepTitle}`)
        ).length;
        const pct = totalSteps > 0 ? Math.round((completedCount / totalSteps) * 100) : 0;

        return (
          <section
            key={path.slug}
            className="rounded-3xl bg-surface p-6 sm:p-7 shadow-[var(--shadow-card)] space-y-6"
          >
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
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
                <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                  {completedCount}/{totalSteps} done
                </span>
              </div>

              <h2 className="text-xl font-semibold tracking-tight">{path.title}</h2>
              <p className="text-sm text-muted-foreground">{path.subtitle}</p>

              <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-2">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>

            <div className="space-y-4">
              {path.steps.map((step) => {
                const stepId = `${path.slug}::${step.stepTitle}`;
                const done = doneIds.includes(stepId);
                return (
                  <div
                    key={step.stepTitle}
                    className={`rounded-2xl p-4 space-y-2.5 transition-colors ${
                      done
                        ? "bg-emerald-500/5 shadow-[inset_0_0_0_1px_rgba(16,185,129,0.3)]"
                        : "bg-surface-2"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => toggleStep(stepId)}
                        className="flex items-start gap-2.5 text-left cursor-pointer"
                      >
                        {done ? (
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                        ) : (
                          <Circle className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                        )}
                        <h3
                          className={`text-sm font-semibold ${
                            done ? "text-emerald-600 dark:text-emerald-400 line-through" : "text-foreground"
                          }`}
                        >
                          {step.stepTitle}
                        </h3>
                      </button>

                      {step.shelfName && (
                        <Link
                          href={`/s/${step.shelfSlug}`}
                          className="text-[11.5px] font-medium text-brand-text hover:underline shrink-0"
                        >
                          {step.shelfName} →
                        </Link>
                      )}
                    </div>
                    <p className="pl-6 text-xs leading-relaxed text-muted-foreground">
                      {step.description}
                    </p>
                    <div className="flex flex-wrap gap-2 pl-6 pt-1">
                      {step.resources.map((res) => (
                        <Link
                          key={res.slug}
                          href={`/r/${res.slug}`}
                          className="inline-flex items-center gap-1 rounded-full bg-surface px-3 py-1 text-xs font-medium text-foreground shadow-[inset_0_0_0_1px_var(--line)] hover:text-brand-text"
                        >
                          <span>{res.title}</span>
                          <ArrowRight className="h-3 w-3 opacity-60" />
                        </Link>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
