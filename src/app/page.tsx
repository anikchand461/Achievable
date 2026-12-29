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
  Smartphone,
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
import { DashboardTopWidgets } from "@/components/DashboardTopWidgets";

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

  const sortedShelfStats = [...shelfCounts]
    .sort((a, b) => b.count - a.count)
    .map((s) => ({
      slug: s.slug,
      name: s.name,
      count: s.count,
      pct: Math.round((s.count / Math.max(1, RESOURCES.length)) * 100),
    }));

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-7 sm:py-8 space-y-14">
      {/* Mobile-first direct Android APK download banner */}
      <section className="md:hidden card-surface rounded-2xl p-4 flex items-center justify-between gap-3 border border-brand/25">
        <div className="flex items-center gap-3 min-w-0">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand-text">
            <Smartphone className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <div className="text-sm font-semibold text-foreground truncate">
              CampusHive Android App
            </div>
            <div className="text-xs text-muted-foreground truncate">
              Install CampusHive.apk directly
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <a
            href="/download/android"
            className="btn-hive inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Download</span>
          </a>
        </div>
      </section>

      {/* Primary Tactile Dashboard Overview */}
      <DashboardTopWidgets
        totalResources={RESOURCES.length}
        totalShelves={SHELVES.length}
        totalHackathons={HACKATHONS.length}
        shelfStats={sortedShelfStats}
        recentResources={thisWeek}
      />

      {/* Animated First-Login Welcome & Guest Unlock Banners */}
      <WelcomeLoginBanner />
      <GuestUnlockBanner />

      {/* Interactive Workspace & Mobile Preview */}
      <section className="grid items-stretch gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8 min-w-0">
          <HeroWorkspacePreview className="mt-0" />
        </div>
        <div className="lg:col-span-4 min-w-0">
          <HeroPhoneCard />
        </div>
      </section>

      {/* Android app download + preview */}
      <AppDownload />

      {/* Stack Marquee */}
      <StackMarquee />

      {/* Everything Inside CampusHive — Core Application Pillars */}
      <ScrollReveal>
        <section className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 rounded-full bg-brand-soft px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-brand-text">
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
                title: "PYQ Hub For All",
                tag: "PYQs · SGPA",
                desc: "Branch-wise semester question papers, MAKAUT syllabus PDFs, SGPA calculator, and placement tracks.",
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
                  className="card-surface shimmer-card group flex flex-col justify-between rounded-2xl p-5"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl neu-inset text-brand-text">
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="rounded-full neu-inset px-2.5 py-0.5 text-[10.5px] font-medium text-muted-foreground">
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
                  <div className="mt-4 inline-flex items-center gap-1 text-[11px] font-semibold text-brand-text">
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
        <section className="card-surface rounded-3xl p-6 sm:p-8 space-y-5">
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
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-text hover:underline"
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
                className="rounded-2xl neu-inset p-4 hover:bg-surface transition-colors"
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
          <h2 className="text-2xl font-semibold tracking-[-0.02em] text-white">
            Know a resource worth sharing?
          </h2>
          <p className="text-sm text-[#c6d9e6]">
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
