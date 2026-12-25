"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Bot,
  Brain,
  Briefcase,
  Cloud,
  Code2,
  Cpu,
  Database,
  GitBranch,
  GraduationCap,
  Layout,
  Network,
  Palette,
  Server,
  Shield,
  Smartphone,
  Sparkles,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import type { Shelf } from "@/data/shelves";

export interface ShelfWithCount extends Shelf {
  count: number;
}

const SHELF_ICONS: Record<string, LucideIcon> = {
  dsa: Code2,
  "cs-core": Cpu,
  "system-design": Network,
  "tools-workflow": Wrench,
  frontend: Layout,
  backend: Server,
  design: Palette,
  "ai-engineering": Sparkles,
  "agent-skills": Bot,
  "ai-ml": Brain,
  mobile: Smartphone,
  data: Database,
  "cloud-devops": Cloud,
  security: Shield,
  "jobs-interviews": Briefcase,
  "open-source-programs": GitBranch,
  "hit-makaut": GraduationCap,
};

const GROUP_STYLES: Record<Shelf["group"], string> = {
  Foundations: "bg-sky-500/10 text-sky-600 dark:text-sky-300",
  Build: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-300",
  Career: "bg-amber-500/10 text-amber-700 dark:text-amber-300",
};

const GROUPS: Array<"All" | Shelf["group"]> = [
  "All",
  "Foundations",
  "Build",
  "Career",
];

export function ShelfExplorer({ shelves }: { shelves: ShelfWithCount[] }) {
  const [group, setGroup] = useState<"All" | Shelf["group"]>("All");

  const visible =
    group === "All" ? shelves : shelves.filter((s) => s.group === group);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        {GROUPS.map((g) => {
          const active = group === g;
          const count =
            g === "All"
              ? shelves.length
              : shelves.filter((s) => s.group === g).length;
          return (
            <button
              key={g}
              type="button"
              onClick={() => setGroup(g)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-all cursor-pointer ${
                active
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "bg-surface text-muted-foreground shadow-[inset_0_0_0_1px_var(--line)] hover:text-foreground"
              }`}
            >
              <span>{g}</span>
              <span
                className={`font-mono text-[11px] ${
                  active ? "opacity-80" : "text-faint"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {visible.map((shelf) => {
          const Icon = SHELF_ICONS[shelf.slug] ?? Code2;
          const badgeStyle = GROUP_STYLES[shelf.group];
          return (
            <Link
              key={shelf.slug}
              href={`/s/${shelf.slug}`}
              className="card-surface group flex flex-col justify-between rounded-2xl p-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex h-8 w-8 items-center justify-center rounded-xl ${badgeStyle}`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="rounded-full bg-surface-2 px-2 py-0.5 font-mono text-[11px] text-muted-foreground">
                    {shelf.count}
                  </span>
                </div>
                <div>
                  <h3 className="text-[14.5px] font-semibold text-foreground group-hover:text-brand-text transition-colors">
                    {shelf.name}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    {shelf.description}
                  </p>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
