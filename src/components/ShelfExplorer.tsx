"use client";

import Link from "next/link";
import { useState } from "react";
import { useSession } from "@/components/AuthProvider";
import { UnlockMoreCard } from "@/components/UnlockMoreCard";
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
  Wrench,
  Zap,
  type LucideIcon,
} from "lucide-react";
import type { Shelf } from "@/data/shelves";

export interface ShelfPreviewItem {
  title: string;
  domain: string;
  pricing: string;
}

export interface ShelfWithCount extends Shelf {
  count: number;
  previews?: ShelfPreviewItem[];
}

const SHELF_ICONS: Record<string, LucideIcon> = {
  dsa: Code2,
  "cs-core": Cpu,
  "system-design": Network,
  "tools-workflow": Wrench,
  frontend: Layout,
  backend: Server,
  design: Palette,
  "ai-engineering": Zap,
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

const FAN_CLASSES = [
  "-rotate-6 -translate-x-2 translate-y-2 group-hover:-rotate-8 group-hover:-translate-y-0.5",
  "z-10 translate-y-0.5 group-hover:-translate-y-1.5",
  "rotate-6 translate-x-2 translate-y-2 group-hover:rotate-8 group-hover:-translate-y-0.5",
];

const CARD_THEMES = [
  "bg-[#18181f] text-zinc-100 border-white/15",
  "bg-white text-zinc-900 border-zinc-200",
  "bg-[#1e1b2e] text-indigo-50 border-indigo-400/25",
];

const GUEST_SHELF_LIMIT = 3;

export function ShelfExplorer({
  shelves,
  totalResources,
}: {
  shelves: ShelfWithCount[];
  totalResources: number;
}) {
  const [group, setGroup] = useState<"All" | Shelf["group"]>("All");
  const { status } = useSession();
  const isAuthenticated = status === "authenticated";

  const filtered =
    group === "All" ? shelves : shelves.filter((s) => s.group === group);
  const visible = isAuthenticated
    ? filtered
    : filtered.slice(0, GUEST_SHELF_LIMIT);
  const hiddenCount = Math.max(0, filtered.length - visible.length);

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-[-0.02em] sm:text-3xl">
            Pick a shelf
          </h2>
          <p className="mt-1.5 text-sm text-muted-foreground">
            {isAuthenticated
              ? `${shelves.length} topic shelves across foundations, build, and career.`
              : `Preview ${GUEST_SHELF_LIMIT} of ${shelves.length} topic shelves — sign in to unlock all ${totalResources} picks.`}
          </p>
        </div>
        <Link
          href={isAuthenticated ? "/explore" : "/login?next=%2Fexplore"}
          className="text-sm font-medium text-brand-text hover:underline shrink-0"
        >
          {isAuthenticated
            ? `All ${totalResources} →`
            : `Unlock all ${totalResources} →`}
        </Link>
      </div>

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

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {visible.map((shelf) => {
          const Icon = SHELF_ICONS[shelf.slug] ?? Code2;
          const badgeStyle = GROUP_STYLES[shelf.group];
          const previews = shelf.previews ?? [];

          return (
            <Link
              key={shelf.slug}
              href={`/s/${shelf.slug}`}
              className="card-surface group relative flex flex-col justify-between overflow-hidden rounded-2xl p-4 pb-0"
            >
              <div className="space-y-2.5 pb-4">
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
                  <h3 className="text-[15px] font-semibold text-foreground group-hover:text-brand-text transition-colors">
                    {shelf.name}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    {shelf.description}
                  </p>
                </div>
              </div>

              {/* Fanned 3-card resource preview stack at bottom edge (like ResourceHive) */}
              {previews.length > 0 && (
                <div
                  aria-hidden="true"
                  className="relative mt-1 flex h-20 items-end justify-center px-1"
                >
                  <div className="flex w-full items-end justify-center -space-x-6">
                    {previews.map((item, idx) => (
                      <div
                        key={item.title}
                        className={`w-[42%] shrink-0 rounded-t-xl border p-2 shadow-md transition-transform duration-300 ease-out ${
                          CARD_THEMES[(idx + shelf.slug.length) % CARD_THEMES.length]
                        } ${FAN_CLASSES[idx] ?? ""}`}
                      >
                        <div className="flex items-center gap-1 opacity-70">
                          <span className="h-1.5 w-1.5 rounded-full bg-rose-400" />
                          <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                        </div>
                        <div className="mt-1 truncate font-mono text-[8px] opacity-65">
                          {item.domain}
                        </div>
                        <div className="mt-0.5 line-clamp-2 text-[9px] font-semibold leading-tight">
                          {item.title}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </Link>
          );
        })}

        {!isAuthenticated && hiddenCount > 0 && (
          <UnlockMoreCard
            title={`+${hiddenCount} more topic shelves`}
            description={`Sign in with Google to unlock all ${shelves.length} shelves across Foundations, Build, and Career.`}
            nextPath="/explore"
          />
        )}
      </div>
      </div>
    </div>
  );
}
