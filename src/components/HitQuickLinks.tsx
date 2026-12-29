"use client";

import { useState } from "react";
import { ArrowRight, ArrowUpRight, Bell, BookOpen, Building2, GraduationCap } from "lucide-react";
import { InAppViewerModal } from "./InAppViewerModal";

const HIT_PORTALS = [
  {
    title: "HIT Official Website & Notices",
    subtitle: "Academic notices, circulars, and campus announcements",
    url: "https://www.hithaldia.ac.in",
    icon: Bell,
  },
  {
    title: "Aryabhatta Central Library (OPAC)",
    subtitle: "75,000+ books, journals, and digital e-resources",
    url: "https://www.hithaldia.ac.in",
    icon: BookOpen,
  },
  {
    title: "NPTEL / SWAYAM Credit Courses",
    subtitle: "4 / 8 / 12-week IIT courses for MAKAUT Honours & MOOCs",
    url: "https://onlinecourses.nptel.ac.in",
    icon: GraduationCap,
  },
  {
    title: "MAKAUT Exam & Form Portal",
    subtitle: "Exam schedules, admit cards, and semester results",
    url: "https://makautexam.net",
    icon: Building2,
  },
];

export function HitQuickLinks() {
  const [activePortal, setActivePortal] = useState<(typeof HIT_PORTALS)[number] | null>(null);

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">
          HIT Official Portals &amp; Campus Links
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Open portals inside CampusHive by default, or jump to their official tab anytime.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {HIT_PORTALS.map((portal) => {
          const Icon = portal.icon;
          return (
            <div
              key={portal.title}
              className="card-surface group flex min-w-0 flex-col justify-between rounded-2xl p-4"
            >
              <button
                type="button"
                onClick={() => setActivePortal(portal)}
                className="text-left cursor-pointer"
              >
                <div className="mb-2.5 flex items-center justify-between">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-surface-2 text-brand-text">
                    <Icon className="h-4 w-4" />
                  </span>
                  <ArrowRight className="h-4 w-4 text-faint group-hover:text-foreground transition-colors" />
                </div>
                <h3 className="text-sm font-semibold text-foreground">
                  {portal.title}
                </h3>
                <p className="mt-1 text-xs text-muted-foreground">
                  {portal.subtitle}
                </p>
              </button>

              <div className="mt-3 flex items-center justify-between border-t border-line/60 pt-2.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setActivePortal(portal)}
                  className="font-medium text-brand-text hover:underline cursor-pointer"
                >
                  Open inside →
                </button>
                <a
                  href={portal.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-0.5 text-muted-foreground hover:text-foreground"
                >
                  <span>Official tab</span>
                  <ArrowUpRight className="h-3 w-3" />
                </a>
              </div>
            </div>
          );
        })}
      </div>

      <InAppViewerModal
        open={Boolean(activePortal)}
        title={activePortal?.title ?? ""}
        subtitle="HIT Official Portal"
        url={activePortal?.url ?? ""}
        onClose={() => setActivePortal(null)}
      />
    </section>
  );
}
