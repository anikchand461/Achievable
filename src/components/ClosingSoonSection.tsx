"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CalendarClock } from "lucide-react";
import { HACKATHONS, Hackathon, getHackathonStatus } from "@/data/events";
import { useSession } from "@/components/AuthProvider";
import { UnlockMoreCard } from "@/components/UnlockMoreCard";

export function ClosingSoonSection() {
  const { data: session, status } = useSession();
  const isAuthenticated = status === "authenticated";
  const [now, setNow] = useState<Date | null>(null);
  const [liveHackathons, setLiveHackathons] = useState<Hackathon[]>([]);

  useEffect(() => {
    if (!isAuthenticated) return;
    const id = window.requestAnimationFrame(() => setNow(new Date()));
    fetch("/api/hackathons")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.live && Array.isArray(data.hackathons) && data.hackathons.length > 0) {
          setLiveHackathons(data.hackathons);
        }
      })
      .catch(() => {});
    return () => window.cancelAnimationFrame(id);
  }, [isAuthenticated]);

  const refDate = now ?? new Date("2026-12-25T12:00:00Z");
  const pool = liveHackathons.length > 0 ? liveHackathons : HACKATHONS;
  const closingSoon = pool.filter(
    (h) => !getHackathonStatus(h.deadlineIso, refDate).isExpired
  ).slice(0, 3);

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">
            Closing soon
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Upcoming hackathon and open-source program deadlines.
          </p>
        </div>
        <div className="flex items-center gap-4 text-sm font-medium">
          <Link
            href={isAuthenticated ? "/hackathons" : "/login?next=%2Fhackathons"}
            className="text-brand-text hover:underline"
          >
            Hackathons →
          </Link>
          {session?.user?.isOwner && (
            <Link href="/programs" className="text-brand-text hover:underline">
              Programs →
            </Link>
          )}
        </div>
      </div>

      {!isAuthenticated ? (
        <UnlockMoreCard
          title="Live Hackathons & Closing-Soon Alerts"
          description="Hackathon listings, deadlines, and registration links are reserved for signed-in CampusHive students."
          nextPath="/hackathons"
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-3">
        {closingSoon.map((hack) => {
          const status = getHackathonStatus(hack.deadlineIso, refDate);
          return (
            <a
              key={hack.id}
              href={hack.url}
              target="_blank"
              rel="noopener noreferrer"
              className="card-surface flex flex-col justify-between rounded-2xl p-5"
            >
              <div>
                <div className="mb-2.5 flex items-center justify-between gap-2 text-xs">
                  <span className="text-muted-foreground">
                    Hackathon · {hack.location}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 font-medium ${
                      status.daysLeft <= 1
                        ? "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                        : "bg-amber-500/15 text-amber-800 dark:text-amber-300"
                    }`}
                  >
                    {status.label}
                  </span>
                </div>
                <h3 className="text-[16px] font-semibold text-foreground">
                  {hack.title}
                </h3>
              </div>

              <div className="mt-4 flex items-center gap-1.5 text-xs text-faint">
                <CalendarClock className="h-3.5 w-3.5" />
                <span>Last date to apply: {hack.deadlineLabel}</span>
              </div>
            </a>
          );
        })}
        </div>
      )}
    </section>
  );
}
