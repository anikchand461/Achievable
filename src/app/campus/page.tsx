import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Briefcase, GraduationCap, MapPin, Terminal } from "lucide-react";
import { getResourcesByShelf } from "@/data/resources";
import { HACKATHONS } from "@/data/events";
import { ResourceCard } from "@/components/ResourceCard";
import { MarTracker } from "@/components/MarTracker";
import { CgpaCalculator } from "@/components/CgpaCalculator";
import { PyqExplorer } from "@/components/PyqExplorer";
import { HitQuickLinks } from "@/components/HitQuickLinks";
import { CampusGate } from "@/components/CampusGate";

export const metadata: Metadata = {
  title: "HIT Haldia Student Hub",
  description:
    "Curated MAKAUT semester resources, NPTEL MOOCs, 100-point MAR tracker, placement prep, and East India hackathons for Haldia Institute of Technology students.",
};

export default function CampusHubPage() {
  const hitResources = getResourcesByShelf("hit-makaut");
  const regionalHacks = HACKATHONS.filter((h) => h.region === "India").slice(0, 4);

  return (
    <CampusGate>
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-14">
      {/* Hero */}
      <section className="card-surface rounded-3xl p-7 sm:p-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
        <div className="space-y-5">
          <div className="inline-flex items-center gap-2 rounded-full bg-honey-soft px-3 py-1 text-xs font-medium text-honey-text">
            <GraduationCap className="h-3.5 w-3.5" />
            <span>Haldia Institute of Technology · MAKAUT</span>
          </div>

          <h1 className="text-3xl font-semibold tracking-tight sm:text-5xl">
            HIT Haldia Student Hub
          </h1>

          <p className="max-w-2xl text-base leading-relaxed text-muted-foreground">
            Built for HIT students: MAKAUT PYQs &amp; NPTEL MOOCs, a 100-point MAR
            checklist, campus placement tracks (TCS NQT, Infosys, Product), and
            West Bengal / India hackathons.
          </p>

          <div className="flex flex-wrap gap-3">
            <Link href="/s/hit-makaut" className="btn-hive px-5 py-2.5 text-sm">
              <span>HIT &amp; MAKAUT Shelf</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/paths"
              className="inline-flex items-center rounded-full bg-surface-2 px-5 py-2.5 text-sm font-medium text-foreground shadow-[inset_0_0_0_1px_var(--line)] hover:bg-background"
            >
              Placement &amp; Learning Paths
            </Link>
          </div>
        </div>

        <div className="shrink-0 self-start md:self-center">
          <div className="flex h-28 w-28 sm:h-36 sm:w-36 items-center justify-center overflow-hidden rounded-3xl border border-line bg-white p-2.5 shadow-[var(--shadow-card)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/thumbnails/hit-haldia-logo.jpg"
              alt="Haldia Institute of Technology logo"
              className="h-full w-full object-contain"
            />
          </div>
        </div>
      </section>

      {/* PYQ Archive (HIT Autonomous & MAKAUT University PYQs) */}
      <PyqExplorer defaultScope="hit" />

      {/* HIT Official Portals */}
      <HitQuickLinks />

      {/* MAR Tracker */}
      <MarTracker />

      {/* MAKAUT SGPA Calculator */}
      <CgpaCalculator />

      {/* MAKAUT & Semester Picks */}
      <section className="space-y-5">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">
              MAKAUT, MOOCs &amp; Semester Essentials
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              High-signal resources for semester exams, NPTEL credits, and
              aptitude rounds.
            </p>
          </div>
          <Link
            href="/s/hit-makaut"
            className="text-sm font-medium text-brand-text hover:underline shrink-0"
          >
            View shelf →
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {hitResources.map((resource) => (
            <ResourceCard
              key={resource.slug}
              resource={resource}
              openInsideByDefault
            />
          ))}
        </div>
      </section>

      {/* HIT Placement Tracks */}
      <section className="grid gap-4 md:grid-cols-2">
        <div className="rounded-3xl bg-surface p-6 shadow-[var(--shadow-card)] space-y-4">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand-text">
            <Briefcase className="h-4 w-4" />
            <span>On-Campus Placement Track</span>
          </div>
          <h3 className="text-lg font-semibold">
            TCS NQT / Digital / Prime, Infosys &amp; Cognizant
          </h3>
          <p className="text-sm text-muted-foreground">
            Focus on quantitative aptitude, core CS (OS, DBMS, CN), and clean
            array/string/tree coding problems.
          </p>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/r/indiabix-aptitude"
              className="rounded-full bg-surface-2 px-3 py-1.5 text-xs font-medium hover:text-brand-text"
            >
              IndiaBIX Aptitude →
            </Link>
            <Link
              href="/r/striver-a2z-dsa-sheet"
              className="rounded-full bg-surface-2 px-3 py-1.5 text-xs font-medium hover:text-brand-text"
            >
              Striver A2Z Sheet →
            </Link>
            <Link
              href="/r/gate-smashers-cs"
              className="rounded-full bg-surface-2 px-3 py-1.5 text-xs font-medium hover:text-brand-text"
            >
              Gate Smashers CS →
            </Link>
          </div>
        </div>

        <div className="rounded-3xl bg-surface p-6 shadow-[var(--shadow-card)] space-y-4">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
            <Terminal className="h-4 w-4" />
            <span>Off-Campus Product &amp; OSS Track</span>
          </div>
          <h3 className="text-lg font-semibold">
            Product Startups, GSoC &amp; Remote Internships
          </h3>
          <p className="text-sm text-muted-foreground">
            Stand out from Haldia with strong GitHub projects, NeetCode
            patterns, system design fundamentals, and merged OSS PRs.
          </p>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/r/neetcode-150"
              className="rounded-full bg-surface-2 px-3 py-1.5 text-xs font-medium hover:text-brand-text"
            >
              NeetCode 150 →
            </Link>
            <Link
              href="/r/system-design-primer"
              className="rounded-full bg-surface-2 px-3 py-1.5 text-xs font-medium hover:text-brand-text"
            >
              System Design Primer →
            </Link>
            <Link
              href="/r/good-first-issue"
              className="rounded-full bg-surface-2 px-3 py-1.5 text-xs font-medium hover:text-brand-text"
            >
              Good First Issue →
            </Link>
          </div>
        </div>
      </section>

      {/* Regional Hackathons */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">
            West Bengal &amp; India Hackathons
          </h2>
          <Link
            href="/hackathons"
            className="text-xs font-medium text-brand-text hover:underline"
          >
            All hackathons →
          </Link>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {regionalHacks.map((hack) => (
            <a
              key={hack.id}
              href={hack.url}
              target="_blank"
              rel="noopener noreferrer"
              className="card-surface block rounded-2xl p-4"
            >
              <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" />
                  {hack.location}
                </span>
                <span>{hack.deadlineLabel}</span>
              </div>
              <div className="mt-1 font-semibold text-foreground">
                {hack.title}
              </div>
            </a>
          ))}
        </div>
      </section>
      </div>
    </CampusGate>
  );
}
