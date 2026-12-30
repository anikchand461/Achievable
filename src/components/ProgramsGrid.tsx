"use client";

import { useEffect, useState } from "react";
import { ArrowUpRight, Calendar, Coins } from "lucide-react";
import type { Program } from "@/data/events";

interface ProgramsGridProps {
  initialPrograms: Program[];
}

/**
 * Renders open-source mentorship & community programs with large 16:9 thumbnails,
 * syncing live status and registration links from /api/programs when cohorts open.
 */
export function ProgramsGrid({ initialPrograms }: ProgramsGridProps) {
  const [programs, setPrograms] = useState<Program[]>(initialPrograms);

  useEffect(() => {
    fetch("/api/programs")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && Array.isArray(d.programs) && d.programs.length > 0) {
          setPrograms(d.programs);
        }
      })
      .catch(() => {});
  }, []);

  return (
    <div className="grid gap-5 md:grid-cols-2">
      {programs.map((program) => {
        const thumbSrc =
          program.thumbnailUrl || `/thumbnails/programs/${program.id}.jpg`;
        return (
          <a
            key={program.id}
            href={program.url}
            target="_blank"
            rel="noopener noreferrer"
            className="card-surface group flex flex-col justify-between overflow-hidden rounded-2xl"
          >
            <div>
              <div className="relative aspect-video w-full overflow-hidden bg-surface-2 border-b border-line">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={thumbSrc}
                  alt={program.title}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                />
                <span
                  className={`absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium backdrop-blur-md ${
                    program.status === "Applications open"
                      ? "bg-emerald-950/75 text-emerald-300 ring-1 ring-emerald-400/30"
                      : "bg-slate-950/75 text-sky-300 ring-1 ring-sky-400/30"
                  }`}
                >
                  {program.live && (
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  )}
                  {program.status}
                </span>
              </div>

              <div className="p-6 pb-0">
                <div className="mb-1.5 text-xs text-muted-foreground">
                  {program.mode}
                </div>

                <h2 className="text-lg font-semibold text-foreground group-hover:text-brand-text transition-colors inline-flex items-center gap-1.5">
                  {program.title}
                  <ArrowUpRight className="h-4 w-4 opacity-60" />
                </h2>
                <p className="text-xs text-faint mt-0.5">{program.organizer}</p>

                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                  {program.description}
                </p>
              </div>
            </div>

            <div className="m-6 mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-faint" />
                {program.timeline}
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                <Coins className="h-3.5 w-3.5 text-honey-text" />
                {program.stipend}
              </span>
            </div>
          </a>
        );
      })}
    </div>
  );
}
