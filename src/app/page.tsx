import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Calculator,
  Compass,
  Download,
  FileCode2,
  FlaskConical,
  GraduationCap,
  Map,
  Trophy,
} from "lucide-react";
import { SHELVES } from "@/data/shelves";
import { RESOURCES, getThisWeekResources } from "@/data/resources";
import { HACKATHONS } from "@/data/events";
import { ClosingSoonSection } from "@/components/ClosingSoonSection";
import { JustAddedSection } from "@/components/JustAddedSection";
import { ShelfExplorer } from "@/components/ShelfExplorer";
import { ScrollReveal } from "@/components/ScrollReveal";
import {
  BentoFeaturesGrid,
  HeroWorkspacePreview,
} from "@/components/HomeShowcase";
import {
  LiveScrollActivitySection,
  StackMarquee,
  ThreeStepGuideStrip,
} from "@/components/AchiMotionSections";
import { StackConstellationSection } from "@/components/StackConstellationSection";
import { FaqSection } from "@/components/FaqSection";
import { GuestUnlockBanner } from "@/components/GuestUnlockBanner";
import { WelcomeLoginBanner } from "@/components/WelcomeLoginBanner";
import { AppDownload, HeroPhoneCard } from "@/components/AppDownload";

export default function HomePage() {
  const thisWeek = getThisWeekResources().slice(0, 4);

  const shelfCounts = SHELVES.map((shelf) => {
    const items = RESOURCES.filter((r) => r.shelf === shelf.slug);
    return {
      ...shelf,
      count: items.length,
      previews: items.slice(0, 3).map((r) => ({
        title: r.title,
        domain: r.domain,
        pricing: r.pricing,
      })),
    };
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20 space-y-24">
      {/* Centered Hero + Interactive Workspace Mockup (dot-grid + ambient aura) */}
      <section className="relative overflow-x-clip text-center">
        <div
          aria-hidden="true"
          className="hero-grid pointer-events-none absolute -inset-x-6 -top-12 h-[420px] opacity-60 [mask-image:radial-gradient(ellipse_75%_65%_at_50%_35%,#000_40%,transparent_100%)]"
        />
        <div
          aria-hidden="true"
          className="animate-pulse-aura pointer-events-none absolute left-1/2 -top-10 h-64 w-[min(92vw,680px)] -translate-x-1/2 rounded-full bg-gradient-to-tr from-indigo-500/18 via-violet-500/12 to-fuchsia-500/12 blur-3xl"
        />

        <div className="relative mx-auto max-w-3xl space-y-6">
          <div className="animate-hero-line-1 inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3.5 py-1.5 text-xs font-medium text-indigo-600 dark:text-indigo-300 backdrop-blur-sm">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <Compass className="h-3.5 w-3.5" />
            <span>Curated for student engineers &amp; developers</span>
          </div>

          <h1 className="text-3xl font-bold tracking-[-0.03em] text-foreground sm:text-5xl md:text-6xl sm:leading-[1.06]">
            <span className="animate-hero-line-1 block">
              Resources worth your time,
            </span>{" "}
            <span className="animate-hero-line-2 relative inline-block mt-1">
              <span className="animate-gradient-flow bg-gradient-to-r from-indigo-600 via-violet-500 to-fuchsia-500 dark:from-indigo-400 dark:via-violet-300 dark:to-fuchsia-300 bg-clip-text text-transparent">
                built for real mastery.
              </span>
              <svg
                aria-hidden="true"
                viewBox="0 0 300 14"
                fill="none"
                className="pointer-events-none absolute -bottom-2 left-0 h-3 w-full"
                preserveAspectRatio="none"
              >
                <defs>
                  <linearGradient id="hive-ink-grad" x1="0" y1="0" x2="300" y2="0" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#6366f1" />
                    <stop offset="50%" stopColor="#a855f7" />
                    <stop offset="100%" stopColor="#ec4899" />
                  </linearGradient>
                </defs>
                <path
                  d="M3 10C72 3.5 186 2.5 297 8.5"
                  stroke="url(#hive-ink-grad)"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  className="animate-draw-ink"
                />
              </svg>
            </span>
          </h1>

          <p className="animate-hero-sub mx-auto max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-lg">
            Courses, sheets, system design primers, and campus tools —
            reviewed by hand, scored out of 9, and sorted into clear shelves.
          </p>

          <div className="animate-hero-sub flex flex-wrap items-center justify-center gap-2.5 pt-2 sm:gap-3.5">
            <Link href="/explore" className="btn-hive px-6 py-3 text-sm">
              <span>Explore {RESOURCES.length} picks</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/campus"
              className="inline-flex items-center gap-2 rounded-full border border-line bg-surface/90 px-5 sm:px-6 py-3 text-sm font-medium text-foreground hover:border-indigo-500/40 hover:bg-surface-2 transition-all backdrop-blur-sm"
            >
              <GraduationCap className="h-4 w-4 text-indigo-500 dark:text-indigo-400" />
              <span>Open Campus Hub</span>
            </Link>
            <Link
              href="/download"
              className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-5 py-3 text-sm font-medium text-indigo-600 dark:text-indigo-300 hover:bg-indigo-500/15 hover:border-indigo-500/50 transition-all backdrop-blur-sm"
            >
              <Download className="h-4 w-4" />
              <span>Android App</span>
            </Link>
            <a
              href="https://github.com/sujitkr268/Achievable"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-line bg-surface/90 px-5 py-3 text-sm font-medium text-foreground hover:border-indigo-500/40 hover:bg-surface-2 transition-all backdrop-blur-sm"
            >
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-white ring-1 ring-black/10">
                <Image
                  src="/github.png"
                  alt="GitHub"
                  width={13}
                  height={13}
                  className="h-3.5 w-3.5"
                />
              </span>
              <span>Star on GitHub</span>
            </a>
          </div>

          <p className="animate-hero-sub pt-1 text-xs text-faint">
            Free for students · {RESOURCES.length}+ hand-reviewed picks · {SHELVES.length} shelves · PYQs &amp; SGPA tools
          </p>
        </div>

        <div className="mt-12 grid items-stretch gap-8 lg:grid-cols-12 lg:gap-7">
          <div className="lg:col-span-8 min-w-0">
            <HeroWorkspacePreview className="mt-0" />
          </div>
          <div className="lg:col-span-4 min-w-0">
            <HeroPhoneCard />
          </div>
        </div>
      </section>

      {/* Android app download + app-style preview diagram (visible at top for all users) */}
      <AppDownload />

      {/* Animated First-Login Welcome Banner */}
      <WelcomeLoginBanner />

      {/* Unauthenticated Visitor Unlock Banner */}
      <GuestUnlockBanner />

      {/* Stack Marquee */}
      <StackMarquee />

      {/* Minimalist Metric Strip */}
      <ScrollReveal>
        <section className="grid grid-cols-2 gap-4 rounded-3xl border border-line bg-surface/60 p-6 sm:grid-cols-4 sm:p-8">
          {[
            { value: `${RESOURCES.length}+`, label: "Reviewed Resources" },
            { value: `${SHELVES.length}`, label: "Topic Shelves" },
            { value: `${HACKATHONS.length}+`, label: "Tracked Events" },
            { value: "100%", label: "Ad-Free & Curated" },
          ].map((stat) => (
            <div key={stat.label} className="space-y-1 text-center sm:text-left">
              <div className="font-mono text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                {stat.value}
              </div>
              <div className="text-xs text-muted-foreground">{stat.label}</div>
            </div>
          ))}
        </section>
      </ScrollReveal>

      {/* Everything Inside CampusHive — Core Application Pillars */}
      <ScrollReveal>
        <section className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
                Complete Student Toolkit
              </div>
              <h2 className="text-2xl font-bold tracking-[-0.025em] text-foreground sm:text-3xl">
                Everything you need, in one workspace.
              </h2>
              <p className="max-w-2xl text-sm text-muted-foreground">
                From curated CS fundamentals and interactive coding labs to university PYQs, research directories, and native Android access.
              </p>
            </div>
            <Link
              href="/explore"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-text hover:underline"
            >
              <span>Explore full library</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: Compass,
                title: "Curated Resource Library",
                tag: `${RESOURCES.length}+ Picks · ${SHELVES.length} Shelves`,
                desc: "Hand-reviewed courses, tools, and papers scored on a 9-point rubric with level & pricing filters.",
                href: "/explore",
              },
              {
                icon: Map,
                title: "Learning Paths",
                tag: "Interactive Checklists",
                desc: "Sequenced roadmaps from CS Foundations to Full-Stack and AI Engineering with progress tracking.",
                href: "/paths",
              },
              {
                icon: BookOpen,
                title: "Books & Tech Labs",
                tag: "AICTE · IIT Virtual Labs",
                desc: "Open-access engineering textbooks plus browser sandboxes like SQLite, Hoppscotch, Godbolt & WebVM.",
                href: "/library",
              },
              {
                icon: FileCode2,
                title: "Cheat Sheets & Primer",
                tag: "Quick References",
                desc: "Instant syntax, Big-O, Git, Docker, SQL, and System Design quick views without leaving the app.",
                href: "/cheatsheets",
              },
              {
                icon: Calculator,
                title: "SGPA & 75% Attendance",
                tag: "Universal Calculator",
                desc: "Calculate semester SGPA, plan target CGPA, and track exactly how many classes you can bunk or need.",
                href: "/sgpa",
              },
              {
                icon: GraduationCap,
                title: "HIT & MAKAUT Campus Hub",
                tag: "PYQs · MAR 100",
                desc: "Branch-wise semester question papers, MAKAUT syllabus PDFs, MAR tracker, and placement tracks.",
                href: "/campus",
              },
              {
                icon: FlaskConical,
                title: "Research & DRDO Desk",
                tag: "IITs · IISc · DRDO",
                desc: "Direct IIT/IISc/NIT faculty directories, DRDO labs, and a 4-phase research internship roadmap.",
                href: "/research",
              },
              {
                icon: Trophy,
                title: "Hackathons & Android App",
                tag: "Live Radar · APK",
                desc: "Live Devfolio, Unstop & Devpost events plus a native Go + Gio Android app with in-app WebView.",
                href: "/hackathons",
              },
            ].map((feat) => {
              const Icon = feat.icon;
              return (
                <Link
                  key={feat.title}
                  href={feat.href}
                  className="shimmer-card group flex flex-col justify-between rounded-2xl border border-line bg-surface/75 p-5 transition-all hover:-translate-y-0.5 hover:border-indigo-500/45 hover:bg-surface-2"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/12 text-indigo-600 ring-1 ring-indigo-500/25 dark:text-indigo-300">
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="rounded-full bg-surface-2 px-2.5 py-0.5 text-[10.5px] font-medium text-muted-foreground ring-1 ring-line">
                        {feat.tag}
                      </span>
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-foreground group-hover:text-brand-text transition-colors">
                        {feat.title}
                      </h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                        {feat.desc}
                      </p>
                    </div>
                  </div>
                  <div className="mt-4 inline-flex items-center gap-1 text-[11px] font-medium text-brand-text">
                    <span>Open</span>
                    <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      </ScrollReveal>

      {/* Open-Source Cheat Sheets & System Design Prep */}
      <ScrollReveal>
        <section className="rounded-3xl border border-line bg-surface/60 p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-1">
              <h2 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
                Free Cheat Sheets &amp; System Design Prep
              </h2>
              <p className="text-sm text-muted-foreground">
                Open-source quick references for coding, architecture, and placement interviews.
              </p>
            </div>
            <Link
              href="/cheatsheets"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-text hover:underline"
            >
              <span>Browse all 15+ sheets</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                title: "System Design Primer",
                tag: "Architecture",
                href: "https://github.com/donnemartin/system-design-primer",
              },
              {
                title: "Developer Roadmaps",
                tag: "roadmap.sh",
                href: "https://roadmap.sh",
              },
              {
                title: "Tech Interview Handbook",
                tag: "Placement Prep",
                href: "https://github.com/yangshun/tech-interview-handbook",
              },
              {
                title: "QuickRef Cheat Sheets",
                tag: "Python · C++ · SQL · Git",
                href: "/cheatsheets",
              },
            ].map((item) => (
              <Link
                key={item.title}
                href={item.href}
                target={item.href.startsWith("http") ? "_blank" : undefined}
                rel={item.href.startsWith("http") ? "noopener noreferrer" : undefined}
                className="rounded-2xl border border-line bg-surface p-4 hover:border-indigo-500/40 hover:bg-surface-2 transition-colors"
              >
                <div className="text-sm font-semibold text-foreground">{item.title}</div>
                <div className="mt-1 text-xs text-muted-foreground">{item.tag}</div>
              </Link>
            ))}
          </div>
        </section>
      </ScrollReveal>

      {/* 3-Column Asymmetric Bento Grid */}
      <BentoFeaturesGrid />

      {/* Every Stack, One Library Constellation */}
      <StackConstellationSection />

      {/* Scroll-Triggered Live Feed + Counting Metrics */}
      <LiveScrollActivitySection />

      {/* 3-Step Onboarding Strip */}
      <ThreeStepGuideStrip />

      {/* Pick a shelf */}
      <section>
        <ShelfExplorer shelves={shelfCounts} totalResources={RESOURCES.length} />
      </section>

      {/* Just added */}
      <JustAddedSection resources={thisWeek} />

      {/* Closing soon */}
      <ClosingSoonSection />

      {/* FAQ Accordion */}
      <FaqSection />

      {/* Contribute CTA */}
      <section className="hero-surface rounded-3xl p-8 sm:p-10 flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
        <div className="space-y-2">
          <h2 className="text-2xl font-semibold tracking-[-0.02em]">
            Know a resource worth sharing?
          </h2>
          <p className="text-sm text-muted-foreground">
            Submit a course, paper, or developer tool—every pick is reviewed before going live.
          </p>
        </div>
        <Link href="/submit" className="btn-hive px-6 py-3 text-sm shrink-0">
          Submit a pick
          <ArrowRight className="h-4 w-4" />
        </Link>
      </section>
    </div>
  );
}
