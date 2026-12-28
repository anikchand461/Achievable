"use client";

import Link from "next/link";
import {
  ArrowRight,
  BookmarkCheck,
  GraduationCap,
  Lock,
  Sparkles,
  Trophy,
} from "lucide-react";
import { signIn, useSession } from "@/components/AuthProvider";

const MEMBER_HIGHLIGHTS = [
  {
    icon: GraduationCap,
    badge: "PYQ Hub For All",
    title: "MAKAUT & HIT PYQs + MAR Tracker",
    desc: "Unlock semester question papers, track activity credits, and save your SGPA history.",
    href: "/login?next=%2Fcampus",
  },
  {
    icon: BookmarkCheck,
    badge: "Cloud Sync",
    title: "Synced Bookmarks & Paths",
    desc: "Save your favorite courses, cheat sheets, and roadmaps across web and Android.",
    href: "/login?next=%2Fsaved",
  },
  {
    icon: Trophy,
    badge: "Live Alerts",
    title: "Hackathons & Tech Feed",
    desc: "Track closing-soon hackathons, developer news, and submit community picks.",
    href: "/login?next=%2Fhackathons",
  },
] as const;

export function GuestUnlockBanner() {
  const { status } = useSession();

  if (status !== "unauthenticated") return null;

  return (
    <section aria-label="Unlock full CampusHive workspace">
      <div className="relative overflow-hidden rounded-3xl border border-indigo-500/25 bg-gradient-to-br from-indigo-500/10 via-surface to-violet-500/10 p-5 sm:p-8 shadow-[var(--shadow-lift)]">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/15 px-3 py-1 text-xs font-medium text-brand-text">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Free 1-click Google Sign-In</span>
            </div>
            <h2 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
              Sign in once to unlock your full student workspace
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Explore curated resources, SGPA tools, and cheat sheets freely—or sign in with Google to unlock PYQs, hackathons, and cloud-synced bookmarks.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => signIn("google", { callbackUrl: "/campus" })}
              className="btn-hive w-full sm:w-auto px-5 py-3 text-sm cursor-pointer"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81Z"
                />
              </svg>
              <span>Continue with Google</span>
            </button>
            <Link
              href="/login"
              className="inline-flex w-full sm:w-auto items-center justify-center gap-1.5 rounded-full border border-line bg-surface/80 px-4 py-3 text-sm font-medium text-foreground hover:border-indigo-500/40 hover:bg-surface-2 transition-colors"
            >
              <span>See what&apos;s inside</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {MEMBER_HIGHLIGHTS.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.title}
                href={item.href}
                className="group flex flex-col justify-between rounded-2xl border border-line bg-surface/80 p-4 backdrop-blur-sm hover:border-indigo-500/40 hover:bg-surface transition-all"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/12 px-2.5 py-0.5 text-[11px] font-medium text-indigo-600 dark:text-indigo-300">
                      <Icon className="h-3 w-3" />
                      {item.badge}
                    </span>
                    <Lock className="h-3.5 w-3.5 text-muted-foreground group-hover:text-brand-text transition-colors" />
                  </div>
                  <div className="text-sm font-semibold text-foreground">
                    {item.title}
                  </div>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {item.desc}
                  </p>
                </div>
                <div className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-brand-text group-hover:underline">
                  <span>Sign in to unlock</span>
                  <ArrowRight className="h-3 w-3" />
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
