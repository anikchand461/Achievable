"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  CheckCircle2,
  Code2,
  Compass,
  FileText,
  GraduationCap,
  Layers,
  Lock,
  Network,
  Search,
  Star,
  Trophy,
} from "lucide-react";
import { SgpaChartSvg, StackedLayersSvg } from "./AchievableArt";
import { ScrollReveal } from "./ScrollReveal";

const WORKSPACE_STEPS = [
  {
    num: "01",
    label: "Check In Once",
    title: "Google OAuth + Campus Check-In",
    summary:
      "Sign in with Google and set your university, college, and branch once to unlock your synced workspace.",
  },
  {
    num: "02",
    label: "Discover",
    title: "48+ Hand-Picked Engineering Resources",
    summary:
      "Skip SEO spam. Every course, sheet, paper, and tool is scored out of 9 and organized into 17 focused shelves.",
  },
  {
    num: "03",
    label: "Track Campus",
    title: "PYQs, Activity Credits & SGPA Tools",
    summary:
      "Sync semester question papers, calculate SGPA/CGPA, and track your activity credits in one workspace.",
  },
] as const;

export function HeroWorkspacePreview({
  className = "mt-14",
}: {
  className?: string;
} = {}) {
  const [activeStep, setActiveStep] = useState(0);
  const [paused, setPaused] = useState(false);
  const [tilt, setTilt] = useState({ x: 0, y: 0, glowX: 50, glowY: 50 });
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => {
      setActiveStep((prev) => (prev + 1) % WORKSPACE_STEPS.length);
    }, 3600);
    return () => window.clearInterval(timer);
  }, [paused]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      x: (0.5 - py) * 6,
      y: (px - 0.5) * 6,
      glowX: px * 100,
      glowY: py * 100,
    });
  };

  const current = WORKSPACE_STEPS[activeStep];

  return (
    <div
      className={`relative mx-auto flex h-full flex-col max-w-5xl ${className}`}
      style={{ perspective: "1200px" }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => {
        setPaused(false);
        setTilt({ x: 0, y: 0, glowX: 50, glowY: 50 });
      }}
      onMouseMove={handleMouseMove}
    >
      {/* Floating 3D Knowledge Tokens (inspired by levitating coins in video) */}
      <div className="animate-levitate-a pointer-events-none absolute left-3 -top-5 z-20 hidden xl:flex items-center gap-2.5 rounded-2xl border border-indigo-500/35 bg-surface/95 px-3.5 py-2 shadow-[0_18px_36px_-10px_rgba(99,102,241,0.35)] backdrop-blur-xl">
        <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 ring-1 ring-indigo-500/30">
          <Code2 className="h-4 w-4" />
        </span>
        <div className="text-left">
          <div className="text-[11.5px] font-semibold text-foreground">DSA &amp; Sheets</div>
          <div className="font-mono text-[10px] text-indigo-600 dark:text-indigo-300">9/9 Verified</div>
        </div>
      </div>

      <div className="animate-levitate-b pointer-events-none absolute right-3 -top-5 z-20 hidden xl:flex items-center gap-2.5 rounded-2xl border border-indigo-500/35 bg-surface/95 px-3.5 py-2 shadow-[0_18px_36px_-10px_rgba(99,102,241,0.35)] backdrop-blur-xl">
        <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 ring-1 ring-emerald-500/30">
          <Network className="h-4 w-4" />
        </span>
        <div className="text-left">
          <div className="text-[11.5px] font-semibold text-foreground">System Design</div>
          <div className="font-mono text-[10px] text-emerald-600 dark:text-emerald-300">18 Deep Dives</div>
        </div>
      </div>

      {/* Subtle static Indigo radial glow behind preview */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-x-10 -top-12 h-72 rounded-full bg-indigo-500/15 blur-3xl"
      />

      <div
        ref={cardRef}
        style={{
          transform: `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
          transition: "transform 220ms cubic-bezier(0.22, 1, 0.36, 1)",
          backgroundImage: `radial-gradient(420px circle at ${tilt.glowX}% ${tilt.glowY}%, rgba(99,102,241,0.14), transparent 60%)`,
        }}
        className="shimmer-card relative flex flex-1 flex-col overflow-hidden rounded-3xl border border-line bg-surface/95 shadow-[var(--shadow-lift)] backdrop-blur-xl"
      >
        {/* Mockup top window bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-surface-2/70 px-5 py-3">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-500/70" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-500/70" />
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500/70" />
            <span className="ml-2 font-mono text-[11px] text-faint">
              campushive.app / workspace
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-1 rounded-2xl sm:rounded-full border border-line bg-background/70 p-1">
            {WORKSPACE_STEPS.map((step, idx) => {
              const active = idx === activeStep;
              return (
                <button
                  key={step.num}
                  type="button"
                  onClick={() => {
                    setActiveStep(idx);
                    setPaused(true);
                  }}
                  className={`rounded-full px-2.5 py-1 text-[11px] sm:px-3 sm:text-[11.5px] font-medium transition-all duration-300 cursor-pointer ${
                    active
                      ? "bg-[#6366F1] text-white shadow-[0_0_20px_rgba(99,102,241,0.55)]"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {step.num} · {step.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Animated step progress line */}
        <div className="h-0.5 w-full bg-surface-2">
          <div
            style={{ width: `${((activeStep + 1) / WORKSPACE_STEPS.length) * 100}%` }}
            className="h-full bg-gradient-to-r from-indigo-500 via-indigo-400 to-violet-400 transition-all duration-500 ease-out"
          />
        </div>

        {/* Interactive Split Body */}
        <div className="grid flex-1 grid-cols-1 gap-8 p-5 sm:p-8 lg:grid-cols-12 lg:items-center">
          <div key={`left-${activeStep}`} className="animate-reveal min-w-0 lg:col-span-5 space-y-4 text-left">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 font-mono text-[11px] font-medium text-indigo-600 dark:text-indigo-300">
              <span>STEP {current.num} / 03</span>
              {!paused && <span className="h-1.5 w-1.5 rounded-full bg-indigo-500 dark:bg-indigo-400 animate-ping" />}
            </div>
            <h3 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
              {current.title}
            </h3>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {current.summary}
            </p>
            <div className="pt-2">
              <Link
                href={activeStep === 2 ? "/campus" : activeStep === 1 ? "/explore" : "/login"}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-text hover:underline"
              >
                <span>Open live view</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          <div key={`right-${activeStep}`} className="animate-reveal min-w-0 lg:col-span-7">
            {activeStep === 0 && (
              <div className="rounded-2xl border border-line bg-background/80 p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-medium text-foreground">
                    <Lock className="h-4 w-4 text-indigo-500 dark:text-indigo-400" />
                    <span>Campus Identity Check</span>
                  </div>
                  <span className="rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                    5-Attempt Shield
                  </span>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 text-left">
                  <div className="rounded-xl border border-line bg-surface p-3">
                    <div className="text-[11px] text-faint">University</div>
                    <div className="mt-0.5 text-xs font-medium text-foreground">Your University</div>
                  </div>
                  <div className="rounded-xl border border-line bg-surface p-3">
                    <div className="text-[11px] text-faint">College</div>
                    <div className="mt-0.5 text-xs font-medium text-foreground">Engineering Dept</div>
                  </div>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-4 py-3 text-xs">
                  <span className="font-mono text-foreground">25010412016</span>
                  <span className="inline-flex items-center gap-1 font-medium text-indigo-600 dark:text-indigo-300">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Unique &amp; Verified
                  </span>
                </div>
              </div>
            )}

            {activeStep === 1 && (
              <div className="rounded-2xl border border-line bg-background/80 p-5 space-y-3 text-left">
                <div className="flex items-center justify-between rounded-xl border border-line bg-surface px-3.5 py-2.5 text-xs text-faint">
                  <span className="inline-flex items-center gap-2">
                    <Search className="h-3.5 w-3.5 text-indigo-400" />
                    <span>Search DSA, System Design, AI Engineering...</span>
                  </span>
                  <kbd className="rounded bg-surface-2 px-1.5 py-0.5 font-mono text-[10px]">⌘K</kbd>
                </div>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  <div className="rounded-xl border border-line bg-surface p-3.5 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-indigo-600 dark:text-indigo-400 font-medium">System Design</span>
                      <span className="inline-flex items-center gap-1 font-mono text-muted-foreground">
                        <Star className="h-2.5 w-2.5 fill-amber-400 text-amber-400" /> 9/9
                      </span>
                    </div>
                    <div className="text-xs font-semibold text-foreground">Designing Data-Intensive Apps</div>
                    <div className="text-[11px] text-faint">Book · Deep internals</div>
                  </div>
                  <div className="rounded-xl border border-line bg-surface p-3.5 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-emerald-600 dark:text-emerald-400 font-medium">AI Engineering</span>
                      <span className="inline-flex items-center gap-1 font-mono text-muted-foreground">
                        <Star className="h-2.5 w-2.5 fill-amber-400 text-amber-400" /> 9/9
                      </span>
                    </div>
                    <div className="text-xs font-semibold text-foreground">Neural Networks: Zero to Hero</div>
                    <div className="text-[11px] text-faint">Course · Free</div>
                  </div>
                </div>
              </div>
            )}

            {activeStep === 2 && (
              <div className="rounded-2xl border border-line bg-background/80 p-5 space-y-3 text-left">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-[11px] text-faint">SGPA Trajectory</div>
                    <div className="font-mono text-lg font-semibold text-foreground">8.94 SGPA</div>
                  </div>
                  <span className="rounded-full bg-indigo-500/15 px-2.5 py-1 font-mono text-[11px] text-indigo-600 dark:text-indigo-300">
                    Credits: 86 / 100
                  </span>
                </div>
                <SgpaChartSvg className="h-20 w-full" />
                <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <FileText className="h-3.5 w-3.5 text-indigo-500 dark:text-indigo-400" />
                    Semester PYQs synced
                  </span>
                  <span className="font-mono text-emerald-600 dark:text-emerald-400">2025–26 Ready</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function BentoFeaturesGrid() {
  return (
    <section className="space-y-8">
      <ScrollReveal>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/25 bg-indigo-500/10 px-3 py-1 text-[11px] font-medium text-indigo-600 dark:text-indigo-300">
              <Layers className="h-3 w-3" />
              <span>Built for clarity</span>
            </div>
            <h2 className="text-2xl font-semibold tracking-[-0.02em] sm:text-3xl">
              Everything serious students need, without noise.
            </h2>
          </div>
        </div>
      </ScrollReveal>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Bento 1: 2 cols wide with stacked 3D SVG layers */}
        <ScrollReveal className="min-w-0 lg:col-span-2" delayMs={60}>
          <div className="card-surface shimmer-card h-full rounded-3xl p-6 sm:p-8 flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
            <div className="space-y-3 max-w-md">
              <div className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-400 ring-1 ring-indigo-500/25">
                <Layers className="h-4 w-4" />
              </div>
              <h3 className="text-xl font-semibold tracking-tight text-foreground">
                Three-layer curation pipeline
              </h3>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Every resource passes community submission, owner review, and
                topic shelving before appearing—so you never waste evenings on
                outdated tutorials.
              </p>
              <div className="flex flex-wrap gap-2 pt-1 text-[11.5px]">
                <span className="rounded-full border border-line bg-surface-2 px-3 py-1 text-muted-foreground">
                  Verified links
                </span>
                <span className="rounded-full border border-line bg-surface-2 px-3 py-1 text-muted-foreground">
                  Free-first sorting
                </span>
                <span className="rounded-full border border-line bg-surface-2 px-3 py-1 text-muted-foreground">
                  Zero ads
                </span>
              </div>
            </div>

            <div className="shrink-0 self-center max-w-full">
              <StackedLayersSvg className="h-48 w-52 sm:h-56 sm:w-60 max-w-full" />
            </div>
          </div>
        </ScrollReveal>

        {/* Bento 2: Quality Matrix */}
        <ScrollReveal delayMs={140}>
          <div className="card-surface shimmer-card h-full rounded-3xl p-6 sm:p-8 flex flex-col justify-between space-y-6">
            <div className="space-y-2.5">
              <div className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-400 ring-1 ring-indigo-500/25">
                <Compass className="h-4 w-4" />
              </div>
              <h3 className="text-lg font-semibold tracking-tight">
                9-point quality bar
              </h3>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Scored across clarity, practical depth, and maintenance.
              </p>
            </div>

            <div className="space-y-2.5 rounded-2xl border border-line bg-background/70 p-4">
              {[
                { label: "Practical depth", pct: "92%" },
                { label: "Clarity & pacing", pct: "88%" },
                { label: "Free accessibility", pct: "95%" },
              ].map((row) => (
                <div key={row.label} className="space-y-1">
                  <div className="flex justify-between text-[11px] text-muted-foreground">
                    <span>{row.label}</span>
                    <span className="font-mono text-foreground">{row.pct}</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-surface-2">
                    <div
                      style={{ width: row.pct }}
                      className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-indigo-300"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </ScrollReveal>

        {/* Bento 3: Live Hackathon Radar */}
        <ScrollReveal delayMs={100}>
          <div className="card-surface shimmer-card h-full rounded-3xl p-6 sm:p-8 flex flex-col justify-between space-y-5">
            <div className="space-y-2">
              <div className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-400 ring-1 ring-indigo-500/25">
                <Trophy className="h-4 w-4" />
              </div>
              <h3 className="text-lg font-semibold tracking-tight">
                Deadline &amp; program radar
              </h3>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Track GSoC, LFX, and regional hackathons before registration closes.
              </p>
            </div>

            <div className="space-y-2">
              {[
                { name: "Smart India Hackathon", tag: "India" },
                { name: "Google Summer of Code", tag: "Open Source" },
              ].map((item) => (
                <div
                  key={item.name}
                  className="flex items-center justify-between rounded-xl border border-line bg-background/70 px-3.5 py-2.5 text-xs"
                >
                  <span className="inline-flex items-center gap-2 font-medium text-foreground">
                    <span className="h-1.5 w-1.5 rounded-full bg-indigo-400 animate-pulse" />
                    {item.name}
                  </span>
                  <span className="font-mono text-[10.5px] text-faint">{item.tag}</span>
                </div>
              ))}
            </div>
          </div>
        </ScrollReveal>

        {/* Bento 4: 2 cols wide Campus Suite */}
        <ScrollReveal className="min-w-0 lg:col-span-2" delayMs={180}>
          <div className="card-surface shimmer-card h-full rounded-3xl p-6 sm:p-8 grid gap-6 sm:grid-cols-2 sm:items-center">
            <div className="space-y-3">
              <div className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 ring-1 ring-indigo-500/25">
                <GraduationCap className="h-4 w-4" />
              </div>
              <h3 className="text-xl font-semibold tracking-tight">
                University &amp; Campus suite
              </h3>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Direct semester PYQ sync, activity credit tracker, and instant
                SGPA calculator built for engineering students.
              </p>
              <Link
                href="/campus"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-text hover:underline"
              >
                <span>Launch Campus Hub</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="rounded-2xl border border-line bg-background/80 p-4 space-y-2">
              <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                <span>Semester Progress</span>
                <span className="font-mono text-indigo-600 dark:text-indigo-400">Live Tools</span>
              </div>
              <SgpaChartSvg className="h-24 w-full" />
            </div>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
