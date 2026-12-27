import Link from "next/link";
import { ArrowRight, Compass, GraduationCap } from "lucide-react";
import { SHELVES } from "@/data/shelves";
import { RESOURCES, getThisWeekResources } from "@/data/resources";
import { HACKATHONS } from "@/data/events";
import { ResourceCard } from "@/components/ResourceCard";
import { ClosingSoonSection } from "@/components/ClosingSoonSection";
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
import { AppDownload } from "@/components/AppDownload";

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
      {/* Centered Hero + Interactive Workspace Mockup (clean static backdrop) */}
      <section className="relative overflow-x-clip text-center">
        <div className="relative mx-auto max-w-3xl space-y-6 animate-reveal">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3.5 py-1 text-xs font-medium text-indigo-600 dark:text-indigo-300">
            <Compass className="h-3.5 w-3.5" />
            <span>Curated for student engineers &amp; developers</span>
          </div>

          <h1 className="text-3xl font-bold tracking-[-0.025em] text-foreground sm:text-5xl md:text-6xl sm:leading-[1.06]">
            Resources worth your time,{" "}
            <span className="bg-gradient-to-r from-indigo-600 via-indigo-500 to-violet-500 dark:from-indigo-400 dark:via-indigo-300 dark:to-violet-300 bg-clip-text text-transparent">
              built for real mastery.
            </span>
          </h1>

          <p className="mx-auto max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-lg">
            Courses, sheets, system design primers, and campus tools —
            reviewed by hand, scored out of 9, and sorted into clear shelves.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2 sm:gap-3.5">
            <Link href="/explore" className="btn-hive px-6 py-3 text-sm">
              <span>Explore {RESOURCES.length} picks</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/campus"
              className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-6 py-3 text-sm font-medium text-foreground hover:border-indigo-500/40 hover:bg-surface-2 transition-all"
            >
              <GraduationCap className="h-4 w-4 text-indigo-500 dark:text-indigo-400" />
              <span>Open Campus Hub</span>
            </Link>
          </div>
        </div>

        <HeroWorkspacePreview />
      </section>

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

      {/* Android app download + app-style preview diagram */}
      <ScrollReveal>
        <AppDownload />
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
      <section className="space-y-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold tracking-[-0.02em] sm:text-3xl">
              Pick a shelf
            </h2>
            <p className="mt-1.5 text-sm text-muted-foreground">
              {SHELVES.length} topic shelves across foundations, build, and career.
            </p>
          </div>
          <Link
            href="/explore"
            className="text-sm font-medium text-brand-text hover:underline shrink-0"
          >
            All {RESOURCES.length} →
          </Link>
        </div>

        <ShelfExplorer shelves={shelfCounts} />
      </section>

      {/* Just added */}
      <section className="space-y-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold tracking-[-0.02em] sm:text-3xl">
              Just added
            </h2>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Fresh picks reviewed and shelved this week.
            </p>
          </div>
          <Link
            href="/this-week"
            className="text-sm font-medium text-brand-text hover:underline shrink-0"
          >
            This week →
          </Link>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          {thisWeek.map((resource) => (
            <ResourceCard key={resource.slug} resource={resource} />
          ))}
        </div>
      </section>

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
