"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  Bookmark,
  Compass,
  Flame,
  GraduationCap,
  Layers,
  Play,
  Sparkles,
  Star,
  Trophy,
} from "lucide-react";
import { useSession } from "@/components/AuthProvider";
import { useSaved } from "@/components/SavedProvider";
import type { Resource } from "@/data/resources";
import resourceThumbnails from "@/data/resource-thumbnails.json";

const THUMBNAIL_MAP = resourceThumbnails as Record<string, string | null>;

interface ShelfStat {
  slug: string;
  name: string;
  count: number;
  pct: number;
}

const DONUT_COLORS = ["#4a90e2", "#367d8d", "#7378b8", "#8ea5b8", "#5fb3a2"];

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good Morning";
  if (hour < 17) return "Good Afternoon";
  return "Good Evening";
}

export function DashboardTopWidgets({
  totalResources,
  totalShelves,
  totalHackathons,
  shelfStats,
  recentResources,
}: {
  totalResources: number;
  totalShelves: number;
  totalHackathons: number;
  shelfStats: ShelfStat[];
  recentResources: Resource[];
}) {
  const { data: session } = useSession();
  const { savedSlugs, savedBookmarks } = useSaved();
  const savedCount = savedSlugs.length + savedBookmarks.length;
  const firstName = session?.user?.name?.split(" ")[0] ?? "Scholar";
  const [greeting, setGreeting] = useState("Welcome back");

  useEffect(() => {
    const id = window.setTimeout(() => {
      setGreeting(getGreeting());
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  const barShelves = shelfStats.slice(0, 7);
  const maxCount = Math.max(1, ...barShelves.map((s) => s.count));

  const topFive = shelfStats.slice(0, 5);
  const topFiveSum = Math.max(
    1,
    topFive.reduce((acc, s) => acc + s.count, 0)
  );

  // Build SVG donut segments
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const donutSegments = topFive.map((shelf, idx) => {
    const fraction = shelf.count / topFiveSum;
    const prevSum = topFive
      .slice(0, idx)
      .reduce((acc, s) => acc + s.count / topFiveSum, 0);
    const dash = fraction * circumference;
    const offset = -prevSum * circumference;
    return {
      ...shelf,
      color: DONUT_COLORS[idx % DONUT_COLORS.length],
      dash,
      offset,
      displayPct: Math.round(fraction * 100),
    };
  });

  return (
    <div className="space-y-6">
      {/* 1. Hero Greeting Banner */}
      <section className="hero-surface relative overflow-hidden rounded-[26px] p-6 sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full bg-[#4b96a6]/25 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-1/3 h-40 w-72 rounded-full bg-[#7378b8]/20 blur-3xl"
        />

        <div className="relative flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div className="max-w-xl space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11.5px] font-medium text-[#cbe4ee] backdrop-blur-xs">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span>Curated for student engineers &amp; developers</span>
            </div>

            <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl md:text-[34px] leading-tight">
              {greeting}, {firstName}!
            </h2>

            <p className="text-sm leading-relaxed text-[#c6d9e6] sm:text-[15px]">
              Resources worth your time, built for real mastery. Courses, cheat
              sheets, system design primers, and campus tools — scored out of 9
              and sorted into clear shelves.
            </p>

            <div className="flex flex-wrap items-center gap-2.5 pt-2">
              <Link href="/explore" className="btn-hive px-5 py-2.5 text-xs sm:text-sm">
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>Explore {totalResources} Picks</span>
              </Link>
              <Link
                href="/campus"
                className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2.5 text-xs sm:text-sm font-medium text-white hover:bg-white/18 transition-colors"
              >
                <GraduationCap className="h-4 w-4 text-[#8fd3e2]" />
                <span>PYQ Hub</span>
              </Link>
              <a
                href="https://github.com/sujitkr268/Achievable"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2.5 text-xs sm:text-sm font-medium text-white hover:bg-white/18 transition-colors"
              >
                <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-white">
                  <Image
                    src="/github.png"
                    alt="GitHub"
                    width={11}
                    height={11}
                    className="h-3 w-3"
                  />
                </span>
                <span>Star on GitHub</span>
              </a>
            </div>
          </div>

          {/* Right Decorative Tactile Badge */}
          <div className="hidden md:flex flex-col items-end justify-center gap-2 shrink-0">
            <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] w-52">
              <div className="flex items-center justify-between text-xs text-[#b8d3e3]">
                <span>Workspace Status</span>
                <Sparkles className="h-3.5 w-3.5 text-[#8fd3e2]" />
              </div>
              <div className="mt-2 text-lg font-bold text-white">
                {totalShelves} Active Shelves
              </div>
              <div className="mt-1 text-[11.5px] text-[#c2d8e6]">
                Free · Freemium · PYQs · SGPA
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Four Pastel Tactile Stat Cards */}
      <section className="grid grid-cols-2 gap-3.5 sm:gap-4 lg:grid-cols-4">
        <Link
          href="/explore"
          className="group rounded-[22px] bg-gradient-to-br from-[#9cd0d6] to-[#83bec5] dark:from-[#234a52] dark:to-[#1a3940] p-4 sm:p-5 shadow-[var(--shadow-card)] border border-white/40 dark:border-white/10 transition-transform hover:-translate-y-0.5"
        >
          <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white/65 dark:bg-white/10 text-[#23545f] dark:text-[#9cd0d6] shadow-xs">
            <Compass className="h-5 w-5" />
          </div>
          <div className="mt-3 text-xs font-medium text-[#21454f] dark:text-[#a8d5dc]">
            Reviewed Resources
          </div>
          <div className="mt-0.5 font-mono text-2xl font-bold text-[#142c33] dark:text-white">
            {totalResources}+
          </div>
          <div className="mt-1 text-[11px] font-medium text-[#24525d] dark:text-[#86b8c0]">
            Hand-picked &amp; scored /9
          </div>
        </Link>

        <Link
          href="/paths"
          className="group rounded-[22px] bg-gradient-to-br from-[#cbd8e3] to-[#b5c7d6] dark:from-[#253746] dark:to-[#1d2c39] p-4 sm:p-5 shadow-[var(--shadow-card)] border border-white/50 dark:border-white/10 transition-transform hover:-translate-y-0.5"
        >
          <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white/75 dark:bg-white/10 text-[#2e485d] dark:text-[#c4d6e5] shadow-xs">
            <Layers className="h-5 w-5" />
          </div>
          <div className="mt-3 text-xs font-medium text-[#344f64] dark:text-[#b4c8d8]">
            Topic Shelves
          </div>
          <div className="mt-0.5 font-mono text-2xl font-bold text-[#182938] dark:text-white">
            {totalShelves}
          </div>
          <div className="mt-1 text-[11px] font-medium text-[#3c576c] dark:text-[#8fa8bc]">
            Clear learning paths
          </div>
        </Link>

        <Link
          href="/hackathons"
          className="group rounded-[22px] bg-gradient-to-br from-[#e4eef5] to-[#cfe0ec] dark:from-[#294054] dark:to-[#203344] p-4 sm:p-5 shadow-[var(--shadow-card)] border border-white/70 dark:border-white/10 transition-transform hover:-translate-y-0.5"
        >
          <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white/85 dark:bg-white/10 text-[#29576e] dark:text-[#9dd2e6] shadow-xs">
            <Trophy className="h-5 w-5" />
          </div>
          <div className="mt-3 text-xs font-medium text-[#355268] dark:text-[#b9d2e3]">
            Tracked Events
          </div>
          <div className="mt-0.5 font-mono text-2xl font-bold text-[#182a38] dark:text-white">
            {totalHackathons}+
          </div>
          <div className="mt-1 text-[11px] font-medium text-[#3f5e75] dark:text-[#8db1c9]">
            Live hackathon radar
          </div>
        </Link>

        <Link
          href="/saved"
          className="group rounded-[22px] bg-gradient-to-br from-[#a1a6d9] to-[#878cc7] dark:from-[#323663] dark:to-[#25284d] p-4 sm:p-5 shadow-[var(--shadow-card)] border border-white/40 dark:border-white/10 transition-transform hover:-translate-y-0.5"
        >
          <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white/65 dark:bg-white/10 text-[#33386b] dark:text-[#c0c4f2] shadow-xs">
            {savedCount > 0 ? (
              <Bookmark className="h-5 w-5" />
            ) : (
              <Flame className="h-5 w-5" />
            )}
          </div>
          <div className="mt-3 text-xs font-medium text-[#292d57] dark:text-[#c3c7eb]">
            {savedCount > 0 ? "Your Saved Picks" : "Ad-Free Quality"}
          </div>
          <div className="mt-0.5 font-mono text-2xl font-bold text-[#1c1f42] dark:text-white">
            {savedCount > 0 ? savedCount : "100%"}
          </div>
          <div className="mt-1 text-[11px] font-medium text-[#2f3463] dark:text-[#9fa4d6]">
            {savedCount > 0 ? "Bookmarked for study" : "Student-first curation"}
          </div>
        </Link>
      </section>

      {/* 3. Analytics Overview Row: Bar Chart + Top Shelves Donut */}
      <section className="grid gap-4 lg:grid-cols-12">
        {/* Left: Library Distribution Bar Chart */}
        <div className="card-surface rounded-[24px] p-5 sm:p-6 lg:col-span-7 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-foreground">
                Library Overview
              </h3>
              <p className="text-xs text-muted-foreground">
                Resources curated across top shelves
              </p>
            </div>
            <Link
              href="/explore"
              className="rounded-full neu-inset px-3 py-1 text-[11px] font-semibold text-muted-foreground hover:text-foreground transition-colors"
            >
              All Shelves
            </Link>
          </div>

          <div className="mt-6 grid grid-cols-7 items-end gap-2 sm:gap-4 h-44 pt-4">
            {barShelves.map((shelf, idx) => {
              const heightPct = Math.max(22, Math.round((shelf.count / maxCount) * 100));
              const barColors = [
                "from-[#cfe4ea] to-[#9bc8d4]",
                "from-[#8fd1db] to-[#5aaab8]",
                "from-[#73b6c6] to-[#478fa1]",
                "from-[#3d8091] to-[#296170]",
                "from-[#6ba0bf] to-[#4a7b9d]",
                "from-[#488ea0] to-[#326b7c]",
                "from-[#7378b8] to-[#535796]",
              ];
              return (
                <Link
                  key={shelf.slug}
                  href={`/s/${shelf.slug}`}
                  title={`${shelf.name}: ${shelf.count} resources`}
                  className="group flex h-full flex-col items-center justify-end gap-2"
                >
                  <span className="font-mono text-[10px] font-semibold text-muted-foreground opacity-80 group-hover:opacity-100">
                    {shelf.count}
                  </span>
                  <div className="flex w-full max-w-[34px] flex-1 items-end">
                    <div
                      style={{ height: `${heightPct}%` }}
                      className={`w-full rounded-t-xl rounded-b-md bg-gradient-to-b ${
                        barColors[idx % barColors.length]
                      } shadow-[3px_4px_10px_rgba(30,55,75,0.22),inset_0_1px_0_rgba(255,255,255,0.45)] transition-all duration-300 group-hover:scale-y-105 origin-bottom`}
                    />
                  </div>
                  <span className="w-full truncate text-center text-[10.5px] font-medium text-muted-foreground group-hover:text-foreground">
                    {shelf.name.split(" ")[0]}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Right: Top Shelves Donut Chart */}
        <div className="card-surface rounded-[24px] p-5 sm:p-6 lg:col-span-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-foreground">
                Top Shelves
              </h3>
              <p className="text-xs text-muted-foreground">
                Share of top 5 tracks
              </p>
            </div>
            <Link
              href="/paths"
              className="rounded-full neu-inset px-3 py-1 text-[11px] font-semibold text-muted-foreground hover:text-foreground transition-colors"
            >
              Paths
            </Link>
          </div>

          <div className="mt-4 flex flex-col sm:flex-row items-center gap-5">
            <div className="relative h-36 w-36 shrink-0">
              <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90">
                <circle
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="none"
                  stroke="var(--surface-2)"
                  strokeWidth="22"
                />
                {donutSegments.map((seg) => (
                  <circle
                    key={seg.slug}
                    cx="70"
                    cy="70"
                    r={radius}
                    fill="none"
                    stroke={seg.color}
                    strokeWidth="22"
                    strokeDasharray={`${seg.dash} ${circumference - seg.dash}`}
                    strokeDashoffset={seg.offset}
                    strokeLinecap="butt"
                  />
                ))}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-mono text-lg font-bold text-foreground">
                  {totalResources}
                </span>
                <span className="text-[10px] text-muted-foreground">picks</span>
              </div>
            </div>

            <div className="w-full space-y-2">
              {donutSegments.map((seg) => (
                <Link
                  key={seg.slug}
                  href={`/s/${seg.slug}`}
                  className="flex items-center justify-between gap-2 text-xs hover:text-brand-text transition-colors"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: seg.color }}
                    />
                    <span className="truncate font-medium text-foreground">
                      {seg.name}
                    </span>
                  </span>
                  <span className="font-mono font-semibold text-muted-foreground shrink-0">
                    {seg.displayPct}%
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 4. Recently Added + PYQ Hub Spotlight Row */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left: Recently Added */}
        <div className="card-surface min-w-0 rounded-[24px] p-4 sm:p-6 lg:col-span-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-bold text-foreground">
              Recently Added
            </h3>
            <Link
              href="/this-week"
              className="shrink-0 rounded-full neu-pill px-3 py-1 text-[11px] font-semibold text-muted-foreground hover:text-foreground transition-colors"
            >
              See All
            </Link>
          </div>

          <div className="space-y-2.5">
            {recentResources.slice(0, 3).map((item) => {
              const thumb = THUMBNAIL_MAP[item.slug];
              return (
                <Link
                  key={item.slug}
                  href={`/r/${item.slug}`}
                  className="group flex min-w-0 items-center justify-between gap-2.5 sm:gap-3 rounded-2xl neu-inset p-2.5 sm:p-3 transition-all hover:bg-surface"
                >
                  <div className="flex flex-1 items-center gap-2.5 sm:gap-3 min-w-0">
                    {thumb ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={thumb}
                        alt={item.title}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="h-10 w-14 sm:h-11 sm:w-16 shrink-0 rounded-xl object-cover shadow-sm"
                      />
                    ) : (
                      <div className="flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#4b96a6] to-[#367d8d] font-mono text-xs sm:text-sm font-bold text-white shadow-sm">
                        {item.domain.replace(/^www\./, "").slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-semibold text-foreground group-hover:text-brand-text transition-colors">
                        {item.title}
                      </div>
                      <div className="truncate text-xs text-muted-foreground">
                        {item.domain} · {item.pricing} · {item.score}/9
                      </div>
                    </div>
                  </div>
                  <span className="inline-flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-b from-[#4b96a6] to-[#367d8d] text-white shadow-sm transition-transform group-hover:scale-105">
                    <Play className="h-3.5 w-3.5 fill-current ml-0.5" />
                  </span>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Right: Featured PYQ Hub Mix */}
        <div className="card-surface min-w-0 rounded-[24px] p-4 sm:p-6 lg:col-span-6 flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-bold text-foreground">
              PYQ Hub &amp; Daily Mix
            </h3>
            <Link
              href="/campus"
              className="shrink-0 rounded-full neu-pill px-3 py-1 text-[11px] font-semibold text-muted-foreground hover:text-foreground transition-colors"
            >
              See All
            </Link>
          </div>

          <Link
            href="/campus"
            className="group relative flex min-h-[168px] sm:min-h-[196px] flex-col justify-end overflow-hidden rounded-2xl bg-gradient-to-br from-[#233a4e] via-[#2e5266] to-[#367d8d] p-4 sm:p-5 text-white shadow-md"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-6 -top-6 h-36 w-36 rounded-full bg-white/10 blur-xl"
            />
            <div className="relative flex items-end justify-between gap-3 sm:gap-4">
              <div className="min-w-0 flex-1">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-[10.5px] font-semibold text-[#cde8f0] backdrop-blur-xs">
                  <GraduationCap className="h-3 w-3 shrink-0" />
                  <span className="truncate">HIT &amp; MAKAUT Ready</span>
                </span>
                <h4 className="mt-2 text-base sm:text-lg font-bold leading-snug">
                  PYQs, SGPA Tools &amp; Study Labs
                </h4>
                <p className="mt-0.5 text-xs text-[#cde0ec]">
                  Semester papers, SGPA planner &amp; placement tracks
                </p>
              </div>
              <span className="inline-flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-b from-[#5ca8b8] to-[#367d8d] text-white shadow-lg ring-2 ring-white/25 transition-transform group-hover:scale-105">
                <Play className="h-4 w-4 fill-current ml-0.5" />
              </span>
            </div>
          </Link>
        </div>
      </section>

      {/* 5. Bottom Discover Pill Bar */}
      <section className="card-surface rounded-[22px] px-5 py-3.5 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl neu-inset text-brand-text">
            <Star className="h-5 w-5 fill-current" />
          </span>
          <div>
            <div className="text-sm font-bold text-foreground">
              Discover new resources ✨
            </div>
            <div className="text-xs text-muted-foreground">
              Hand-reviewed picks &amp; study tools made for your engineering journey
            </div>
          </div>
        </div>
        <Link href="/explore" className="btn-hive px-5 py-2.5 text-xs sm:text-sm shrink-0">
          <span>Explore Now</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </section>
    </div>
  );
}
