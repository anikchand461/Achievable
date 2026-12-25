"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, CalendarClock, MapPin } from "lucide-react";
import { HACKATHONS, Hackathon, Region, getHackathonStatus } from "@/data/events";

const REGIONS: Array<Region | "Everywhere"> = [
  "Everywhere",
  "Online",
  "India",
  "USA",
  "Canada",
  "Europe",
  "Asia-Pacific",
];

export default function HackathonsPage() {
  const [region, setRegion] = useState<Region | "Everywhere">("Everywhere");
  const [showEnded, setShowEnded] = useState(false);
  const [now, setNow] = useState<Date | null>(null);
  const [liveHackathons, setLiveHackathons] = useState<Hackathon[]>([]);
  const [isLive, setIsLive] = useState(false);

  useEffect(() => {
    const id = window.requestAnimationFrame(() => setNow(new Date()));
    fetch("/api/hackathons")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.live && Array.isArray(data.hackathons) && data.hackathons.length > 0) {
          setLiveHackathons(data.hackathons);
          setIsLive(true);
        }
      })
      .catch(() => {});
    return () => window.cancelAnimationFrame(id);
  }, []);

  const allHackathons = useMemo(() => {
    if (liveHackathons.length === 0) return HACKATHONS;
    const seen = new Set(liveHackathons.map((h) => h.url.toLowerCase()));
    return [
      ...liveHackathons,
      ...HACKATHONS.filter((h) => !seen.has(h.url.toLowerCase())),
    ];
  }, [liveHackathons]);

  const enriched = useMemo(() => {
    const refDate = now ?? new Date("2026-12-25T12:00:00Z");
    return allHackathons.map((h) => ({
      ...h,
      status: getHackathonStatus(h.deadlineIso, refDate),
    }));
  }, [allHackathons, now]);

  const activeList = enriched.filter((h) => !h.status.isExpired);

  const filtered = useMemo(() => {
    return enriched.filter((h) => {
      if (!showEnded && h.status.isExpired) return false;
      if (region !== "Everywhere" && h.region !== region) return false;
      return true;
    });
  }, [enriched, region, showEnded]);

  const closesSoonCount = activeList.filter((h) => h.status.daysLeft <= 7).length;
  const onlineCount = activeList.filter((h) => h.region === "Online").length;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-8">
      <div className="space-y-3">
        <div className="text-xs text-muted-foreground">
          <Link href="/" className="hover:text-foreground">
            Home
          </Link>{" "}
          / Hackathons
        </div>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Hackathon calendar
        </h1>
        <p className="max-w-2xl text-base text-muted-foreground">
          Open hackathons, online and in person, across India and worldwide.
          Countdowns update dynamically from each deadline.
        </p>

        <div className="flex flex-wrap gap-2 pt-1 text-xs">
          <span className="rounded-full bg-surface px-3 py-1.5 font-medium shadow-[inset_0_0_0_1px_var(--line)]">
            {activeList.length} open
          </span>
          <span className="rounded-full bg-rose-500/10 px-3 py-1.5 font-medium text-rose-700 dark:text-rose-300">
            {closesSoonCount} close this week
          </span>
          <span className="rounded-full bg-sky-500/10 px-3 py-1.5 font-medium text-sky-700 dark:text-sky-300">
            {onlineCount} online
          </span>
          {isLive && (
            <span className="rounded-full bg-emerald-500/10 px-3 py-1.5 font-medium text-emerald-700 dark:text-emerald-300">
              Live feed synced
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {REGIONS.map((r) => {
            const count =
              r === "Everywhere"
                ? activeList.length
                : activeList.filter((h) => h.region === r).length;
            return (
              <button
                key={r}
                type="button"
                onClick={() => setRegion(r)}
                className={`rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-colors cursor-pointer ${
                  region === r
                    ? "bg-primary text-primary-foreground"
                    : "bg-surface text-muted-foreground shadow-[inset_0_0_0_1px_var(--line)] hover:text-foreground"
                }`}
              >
                {r} ({count})
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setShowEnded((v) => !v)}
          className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
            showEnded
              ? "bg-primary text-primary-foreground"
              : "bg-surface text-muted-foreground shadow-[inset_0_0_0_1px_var(--line)] hover:text-foreground"
          }`}
        >
          {showEnded ? "Showing ended" : "Show ended"}
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {filtered.map((hack) => (
          <a
            key={hack.id}
            href={hack.url}
            target="_blank"
            rel="noopener noreferrer"
            className={`card-surface group flex flex-col justify-between rounded-2xl p-5 ${
              hack.status.isExpired ? "opacity-65" : ""
            }`}
          >
            <div>
              <div className="mb-3 flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1 text-muted-foreground">
                  <MapPin className="h-3.5 w-3.5" />
                  {hack.location} · {hack.organizer}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 font-medium ${
                    hack.status.isExpired
                      ? "bg-surface-2 text-faint"
                      : hack.status.daysLeft <= 1
                      ? "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                      : "bg-amber-500/15 text-amber-800 dark:text-amber-300"
                  }`}
                >
                  {hack.status.label}
                </span>
              </div>

              <h2 className="text-lg font-semibold text-foreground group-hover:text-brand-text transition-colors inline-flex items-center gap-1.5">
                {hack.title}
                <ArrowUpRight className="h-4 w-4 opacity-60" />
              </h2>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {hack.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-surface-2 px-2.5 py-0.5 text-[11.5px] text-muted-foreground"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-4 flex items-center gap-1.5 border-t border-line pt-3 text-xs text-faint">
              <CalendarClock className="h-3.5 w-3.5" />
              <span>Apply by {hack.deadlineLabel}</span>
            </div>
          </a>
        ))}
      </div>
    </div>
  );
}
