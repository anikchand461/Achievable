"use client";

import { useEffect, useState } from "react";
import { ArrowUpRight, GitPullRequest } from "lucide-react";
interface LiveIssue {
  id: number;
  title: string;
  repo: string;
  url: string;
  labels: string[];
}

export function GoodFirstIssues() {
  const [issues, setIssues] = useState<LiveIssue[]>([]);
  const [isLive, setIsLive] = useState(false);

  useEffect(() => {
    fetch("/api/issues")
      .then((r) => r.json())
      .then((d) => {
        setIssues(d.issues ?? []);
        setIsLive(Boolean(d.live));
      })
      .catch(() => {});
  }, []);

  if (issues.length === 0) return null;

  return (
    <section className="rounded-3xl bg-surface p-6 sm:p-8 shadow-[var(--shadow-card)] space-y-5">
      <div className="space-y-1">
        <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
          <GitPullRequest className="h-4 w-4" />
          <span>{isLive ? "Live GitHub Feed" : "Open Source Starter Issues"}</span>
        </div>
        <h2 className="text-xl font-semibold">
          Fresh &ldquo;Good First Issues&rdquo; for GSoC &amp; LFX Prep
        </h2>
        <p className="text-sm text-muted-foreground">
          Open beginner-friendly issues pulled directly from GitHub so you can
          start landing PRs early.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {issues.map((issue) => (
          <a
            key={issue.id}
            href={issue.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-col justify-between rounded-2xl bg-surface-2 p-4 hover:bg-background transition-colors shadow-[inset_0_0_0_1px_var(--line)]"
          >
            <div>
              <div className="font-mono text-[11.5px] text-brand-text truncate">
                {issue.repo}
              </div>
              <div className="mt-1 text-sm font-semibold text-foreground line-clamp-2">
                {issue.title}
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1">
                {issue.labels.map((label) => (
                  <span
                    key={label}
                    className="rounded-full bg-background px-2 py-0.5 text-[10.5px] text-muted-foreground"
                  >
                    {label}
                  </span>
                ))}
              </div>
              <ArrowUpRight className="h-3.5 w-3.5 text-faint shrink-0" />
            </div>
          </a>
        ))}
      </div>
    </section>
  );
}
