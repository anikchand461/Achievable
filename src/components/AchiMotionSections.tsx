"use client";

import { useEffect, useRef, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  Clock,
  Code2,
  Cpu,
  Database,
  FileText,
  GitBranch,
  GraduationCap,
  Layers,
  Lock,
  ShieldCheck,
  Sparkles,
  Terminal,
} from "lucide-react";
import { CompanionBlobSvg } from "./AchievableArt";
import { ScrollReveal } from "./ScrollReveal";

const MARQUEE_ITEMS = [
  { label: "DSA & Patterns", icon: Code2 },
  { label: "System Design", icon: Layers },
  { label: "CS Core", icon: Cpu },
  { label: "Databases", icon: Database },
  { label: "Git & DevOps", icon: Terminal },
  { label: "Semester PYQs", icon: FileText },
  { label: "SGPA Tracker", icon: GraduationCap },
  { label: "Open Source", icon: GitBranch },
  { label: "AI Engineering", icon: Sparkles },
  { label: "Curated Books", icon: BookOpen },
];

export function StackMarquee() {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-line bg-surface/60 py-3.5">
      <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-background to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-background to-transparent" />

      <div className="animate-marquee items-center gap-3 px-4">
        {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, idx) => {
          const Icon = item.icon;
          return (
            <span
              key={`${item.label}-${idx}`}
              className="inline-flex shrink-0 items-center gap-2 rounded-full border border-line bg-surface px-3.5 py-1.5 text-xs font-medium text-muted-foreground"
            >
              <Icon className="h-3.5 w-3.5 text-indigo-400" />
              <span>{item.label}</span>
            </span>
          );
        })}
      </div>
    </div>
  );
}

const FEED_ROWS = [
  {
    title: "Synced 2025–26 CSE PYQ papers",
    sub: "Campus Archive · Direct PDFs",
    status: "Done",
    tone: "emerald",
    time: "09:12",
  },
  {
    title: "Verified university roll uniqueness lock",
    sub: "Auth · 5-attempt shield",
    status: "Active",
    tone: "indigo",
    time: "09:18",
  },
  {
    title: "Scored Designing Data-Intensive Apps",
    sub: "System Design · 9/9",
    status: "Done",
    tone: "emerald",
    time: "09:24",
  },
  {
    title: "Tracked Smart India Hackathon deadline",
    sub: "Events · National",
    status: "Live",
    tone: "amber",
    time: "09:31",
  },
  {
    title: "Updated 100-point activity credit tracker",
    sub: "Campus Hub · Semester tools",
    status: "Done",
    tone: "emerald",
    time: "09:40",
  },
] as const;

export function LiveScrollActivitySection() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const [triggered, setTriggered] = useState(false);
  const [picksCount, setPicksCount] = useState(0);
  const [hoursSaved, setHoursSaved] = useState(0);
  const [visibleRows, setVisibleRows] = useState(0);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setTriggered(true);
          observer.disconnect();
        }
      },
      { threshold: 0.25 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!triggered) return;
    let frame = 0;
    const totalFrames = 28;
    const counter = window.setInterval(() => {
      frame += 1;
      const progress = Math.min(1, frame / totalFrames);
      const eased = 1 - Math.pow(1 - progress, 3);
      setPicksCount(Math.round(eased * 48));
      setHoursSaved(Number((eased * 6.5).toFixed(1)));
      if (frame >= totalFrames) window.clearInterval(counter);
    }, 28);

    const rowTimers = FEED_ROWS.map((_, idx) =>
      window.setTimeout(() => {
        setVisibleRows((prev) => Math.max(prev, idx + 1));
      }, idx * 240)
    );

    return () => {
      window.clearInterval(counter);
      rowTimers.forEach((id) => window.clearTimeout(id));
    };
  }, [triggered]);

  return (
    <section
      ref={sectionRef}
      className="relative overflow-hidden rounded-3xl border border-line bg-surface p-7 sm:p-11 shadow-[var(--shadow-card)]"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-indigo-500/15 blur-3xl"
      />

      <div className="relative grid gap-10 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-5 space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-[11px] font-medium text-indigo-600 dark:text-indigo-300">
            <Clock className="h-3 w-3" />
            <span>Zero wasted study hours</span>
          </div>

          <h2 className="text-2xl font-bold tracking-[-0.02em] text-foreground sm:text-4xl">
            While you focus on{" "}
            <span className="text-indigo-600 dark:text-indigo-400">one subject.</span>
          </h2>

          <p className="text-sm leading-relaxed text-muted-foreground">
            Achievable keeps resources scored, PYQ links synced, and campus
            deadlines organized in one calm feed—so you skip endless searching.
          </p>

          <div className="flex flex-wrap items-center gap-8 sm:gap-10 pt-2">
            <div>
              <div className="font-mono text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                {picksCount}
              </div>
              <div className="text-xs text-muted-foreground">
                curated picks ready
              </div>
            </div>
            <div>
              <div className="font-mono text-3xl font-bold tracking-tight text-indigo-600 dark:text-indigo-400 sm:text-4xl">
                {hoursSaved.toFixed(1)}h
              </div>
              <div className="text-xs text-muted-foreground">
                search time saved/wk
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 pt-1">
            <div className="animate-bob-1">
              <CompanionBlobSvg variant="indigo" className="h-14 w-14" />
            </div>
            <div className="rounded-2xl border border-line bg-background/80 px-3.5 py-2 text-xs text-muted-foreground">
              <span className="font-medium text-foreground">All synced!</span>{" "}
              Scroll-triggered live feed →
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          <div className="rounded-2xl border border-line bg-background/85 p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-line pb-3 text-xs">
              <span className="font-semibold text-foreground">
                Today&apos;s workspace feed
              </span>
              <span className="font-mono text-[11px] text-faint">
                LIVE · {visibleRows}/{FEED_ROWS.length}
              </span>
            </div>

            <div className="space-y-2">
              {FEED_ROWS.map((row, idx) => {
                const shown = idx < visibleRows;
                const badgeClass =
                  row.tone === "emerald"
                    ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                    : row.tone === "indigo"
                    ? "bg-indigo-500/15 text-indigo-600 dark:text-indigo-300"
                    : "bg-amber-500/15 text-amber-700 dark:text-amber-300";

                return (
                  <div
                    key={row.title}
                    className={`flex items-center justify-between gap-3 rounded-xl border border-line bg-surface px-3.5 py-2.5 transition-all duration-500 ease-out ${
                      shown
                        ? "opacity-100 translate-y-0"
                        : "opacity-0 translate-y-4"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="truncate text-xs font-medium text-foreground">
                        {row.title}
                      </div>
                      <div className="text-[11px] text-faint">{row.sub}</div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-medium ${badgeClass}`}
                      >
                        {row.status}
                      </span>
                      <span className="font-mono text-[10.5px] text-faint">
                        {row.time}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

const CONTROL_RULES = [
  {
    id: "roll",
    label: "Unique university roll per student",
    note: "Always active",
    defaultOn: true,
  },
  {
    id: "lockout",
    label: "5-attempt lockout on failed verification",
    note: "2 min cooldown",
    defaultOn: true,
  },
  {
    id: "review",
    label: "Owner review before community picks go live",
    note: "Owner controlled",
    defaultOn: true,
  },
  {
    id: "free",
    label: "Highlight free & open-source picks first",
    note: "Preference",
    defaultOn: false,
  },
];

export function SafetyTogglesSection() {
  const [toggles, setToggles] = useState<Record<string, boolean>>({
    roll: true,
    lockout: true,
    review: true,
    free: false,
  });

  const enabledCount = Object.values(toggles).filter(Boolean).length;

  return (
    <ScrollReveal>
      <section className="grid gap-6 lg:grid-cols-12 lg:items-center rounded-3xl border border-line bg-surface p-7 sm:p-10 shadow-[var(--shadow-card)]">
        {/* Left: Expressive Companions & Approve Preview (like 00:00 in achi.mp4) */}
        <div className="lg:col-span-5 flex flex-col items-center justify-center rounded-2xl border border-line bg-background/70 p-6 space-y-5">
          <div className="flex items-end justify-center gap-3">
            <div className="animate-bob-1">
              <CompanionBlobSvg variant="indigo" className="h-16 w-16" />
            </div>
            <div className="animate-bob-2">
              <CompanionBlobSvg variant="emerald" className="h-14 w-14" />
            </div>
            <div className="animate-bob-3">
              <CompanionBlobSvg variant="sky" className="h-14 w-14" />
            </div>
            <div className="animate-bob-4">
              <CompanionBlobSvg variant="amber" className="h-12 w-12" />
            </div>
          </div>

          <div className="w-full rounded-2xl border border-line bg-surface p-4 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                <ShieldCheck className="h-4 w-4 text-indigo-400" />
                Protection Rules
              </span>
              <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                {enabledCount}/4 Active
              </span>
            </div>
            <div className="text-[11.5px] text-muted-foreground">
              Toggle rules on the right—every sensitive action stays gated behind
              Google OAuth and owner approval.
            </div>
          </div>
        </div>

        {/* Right: Interactive Toggle List */}
        <div className="lg:col-span-7 space-y-5">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-[11px] font-medium text-indigo-600 dark:text-indigo-300">
              <Lock className="h-3 w-3" />
              <span>Owner stays in charge</span>
            </div>
            <h2 className="text-2xl font-bold tracking-[-0.02em] sm:text-3xl">
              Strict verification before anything publishes.
            </h2>
            <p className="text-sm text-muted-foreground">
              Submissions wait in your <code className="font-mono text-xs">/admin</code>{" "}
              queue, and student check-ins enforce unique university roll numbers.
            </p>
          </div>

          <div className="space-y-2.5">
            {CONTROL_RULES.map((rule) => {
              const on = toggles[rule.id];
              return (
                <button
                  key={rule.id}
                  type="button"
                  onClick={() =>
                    setToggles((prev) => ({ ...prev, [rule.id]: !prev[rule.id] }))
                  }
                  className="flex w-full items-center justify-between gap-4 rounded-2xl border border-line bg-background/70 px-4 py-3 text-left hover:border-indigo-500/35 transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-foreground">
                      {rule.label}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="hidden sm:inline text-[11px] text-faint">
                      {rule.note}
                    </span>
                    <span
                      className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors duration-200 ${
                        on ? "bg-[#6366F1]" : "bg-surface-2"
                      }`}
                    >
                      <span
                        className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform duration-200 ${
                          on ? "translate-x-4.5" : "translate-x-1"
                        }`}
                      />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>
    </ScrollReveal>
  );
}

export function ThreeStepGuideStrip() {
  const steps = [
    {
      num: "1",
      title: "Sign in with Google",
      desc: "One-click OAuth keeps your saved resources and campus profile synced.",
      badge: "Instant setup",
    },
    {
      num: "2",
      title: "Pick a shelf or path",
      desc: "Filter 17 focused shelves or follow curated learning roadmaps.",
      badge: "48+ resources",
    },
    {
      num: "3",
      title: "Unlock Campus Hub",
      desc: "Enter your university roll once for PYQs, activity credits, and SGPA tools.",
      badge: "Verified access",
    },
  ];

  return (
    <section className="space-y-6">
      <ScrollReveal>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1.5">
            <h2 className="text-2xl font-semibold tracking-[-0.02em] sm:text-3xl">
              Up and running in three steps.
            </h2>
            <p className="text-sm text-muted-foreground">
              No clutter, no ads—start studying in under a minute.
            </p>
          </div>
        </div>
      </ScrollReveal>

      <div className="grid gap-4 md:grid-cols-3">
        {steps.map((step, idx) => (
          <ScrollReveal key={step.num} delayMs={idx * 100}>
            <div className="card-surface shimmer-card h-full rounded-3xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-indigo-500/15 font-mono text-xs font-bold text-indigo-600 dark:text-indigo-300 ring-1 ring-indigo-500/30">
                  {step.num}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-surface-2 px-2.5 py-0.5 text-[11px] text-muted-foreground">
                  <CheckCircle2 className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                  {step.badge}
                </span>
              </div>
              <div className="space-y-1.5">
                <h3 className="text-base font-semibold text-foreground">
                  {step.title}
                </h3>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {step.desc}
                </p>
              </div>
            </div>
          </ScrollReveal>
        ))}
      </div>
    </section>
  );
}
