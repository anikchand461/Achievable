"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { signIn, signOut, useSession } from "@/components/AuthProvider";
import Link from "next/link";
import {
  AlertCircle,
  BookmarkCheck,
  GraduationCap,
  Lock,
  LogOut,
  ShieldCheck,
  Sparkles,
  Trophy,
} from "lucide-react";

const NEXT_CONTEXT_MAP: Record<
  string,
  { badge: string; title: string; subtitle: string }
> = {
  "/r/": {
    badge: "Course & Resource",
    title: "Sign in to open this course",
    subtitle:
      "Sign in with Google to open external courses, watch embedded playlists, read full reviews, and save bookmarks.",
  },
  "/explore": {
    badge: "Explore Library",
    title: "Unlock all curated courses & tools",
    subtitle:
      "Sign in with Google to search, filter, and explore all hand-reviewed courses, sheets, and developer tools.",
  },
  "/campus": {
    badge: "PYQ Hub For All",
    title: "Unlock PYQ Hub For All",
    subtitle:
      "Sign in with Google to access MAKAUT/HIT PYQs, SGPA calculator, and your study timer.",
  },
  "/hackathons": {
    badge: "Live Hackathons",
    title: "Never miss a hackathon deadline",
    subtitle:
      "Sign in to browse live hackathons, closing-soon alerts, and student competitions.",
  },
  "/saved": {
    badge: "Saved Library",
    title: "Sync your saved resources",
    subtitle:
      "Sign in to access your bookmarked courses, sheets, and paths across web and Android.",
  },
  "/submit": {
    badge: "Community Picks",
    title: "Share a resource with students",
    subtitle:
      "Sign in with Google to submit a course, paper, or developer tool for review.",
  },
  "/this-week": {
    badge: "Fresh Picks",
    title: "See what was added this week",
    subtitle:
      "Sign in to explore the latest hand-reviewed resources and weekly updates.",
  },
  "/news": {
    badge: "Tech Feed",
    title: "Open the live developer feed",
    subtitle:
      "Sign in to read curated stories from Hacker News, Dev.to, and Lobsters in one place.",
  },
};

const UNLOCK_PERKS = [
  {
    icon: GraduationCap,
    title: "PYQ Hub & Tools",
    desc: "Semester question papers, campus portals, and SGPA tools.",
  },
  {
    icon: BookmarkCheck,
    title: "Synced Bookmarks",
    desc: "Save courses and roadmaps across web and Android.",
  },
  {
    icon: Trophy,
    title: "Hackathons & Alerts",
    desc: "Live competitions, closing-soon reminders, and tech feed.",
  },
] as const;

const emptySubscribe = () => () => {};

export function LoginClient({ configured }: { configured: boolean }) {
  const { data: session, status } = useSession();
  const [backendOAuthConfigured, setBackendOAuthConfigured] = useState<
    boolean | null
  >(configured ? true : null);
  const searchString = useSyncExternalStore(
    emptySubscribe,
    () => window.location.search,
    () => ""
  );

  useEffect(() => {
    let active = true;
    // Always ping /api/health on /login mount to wake the backend if it is sleeping.
    fetch("/api/health")
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!active || configured) return;
        setBackendOAuthConfigured(Boolean(json?.googleAuthConfigured));
      })
      .catch(() => {
        if (!active || configured) return;
        setBackendOAuthConfigured(false);
      });
    return () => {
      active = false;
    };
  }, [configured]);

  if (status === "loading") {
    return (
      <div className="hero-surface rounded-3xl p-8 space-y-4">
        <div className="mx-auto h-10 w-10 animate-pulse rounded-2xl bg-surface-2" />
        <div className="mx-auto h-6 w-48 animate-pulse rounded-lg bg-surface-2" />
        <div className="mx-auto h-4 w-64 animate-pulse rounded-lg bg-surface-2" />
        <div className="h-11 w-full animate-pulse rounded-full bg-surface-2" />
      </div>
    );
  }

  if (session?.user) {
    return (
      <div className="hero-surface rounded-3xl p-8 space-y-5 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 ring-1 ring-emerald-500/20">
          <ShieldCheck className="h-6 w-6" />
        </div>
        <div className="space-y-1">
          <h2 className="text-xl font-semibold">
            Welcome back, {session.user.name}
          </h2>
          <p className="text-sm text-muted-foreground">{session.user.email}</p>
        </div>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link href="/" className="btn-hive px-5 py-2.5 text-sm">
            Explore CampusHive
          </Link>
          <button
            type="button"
            onClick={() => signOut()}
            className="inline-flex items-center gap-2 rounded-full border border-line bg-surface-2 px-5 py-2.5 text-sm font-medium text-foreground hover:bg-background transition-colors cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </button>
        </div>
      </div>
    );
  }

  const searchParams = new URLSearchParams(searchString);
  const nextPath = searchParams.get("next");
  const isBlocked = searchParams.get("error") === "blocked";

  const contextKey = nextPath
    ? Object.keys(NEXT_CONTEXT_MAP).find((prefix) =>
        nextPath.startsWith(prefix)
      )
    : undefined;
  const contextCopy = contextKey ? NEXT_CONTEXT_MAP[contextKey] : null;

  return (
    <div className="hero-surface rounded-3xl p-6 sm:p-9 space-y-6">
      <div className="space-y-2.5 text-center">
        <div className="mx-auto inline-flex items-center gap-1.5 rounded-full bg-honey-soft px-3 py-1 text-xs font-medium text-honey-text">
          {contextCopy ? (
            <Sparkles className="h-3.5 w-3.5" />
          ) : (
            <Lock className="h-3.5 w-3.5" />
          )}
          <span>{contextCopy?.badge ?? "Curated student workspace"}</span>
        </div>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          {contextCopy?.title ?? "Sign in to CampusHive"}
        </h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {contextCopy?.subtitle ??
            "Use your Google account to unlock PYQ Hub For All, sync bookmarks, and track your prep."}
        </p>
      </div>

      {/* What you unlock strip */}
      <div className="grid gap-2.5 rounded-2xl border border-line bg-surface/65 p-3.5 sm:p-4">
        {UNLOCK_PERKS.map((perk) => {
          const Icon = perk.icon;
          return (
            <div key={perk.title} className="flex items-start gap-3 text-left">
              <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-indigo-500/12 text-indigo-600 dark:text-indigo-300 ring-1 ring-indigo-500/20">
                <Icon className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-foreground sm:text-[13px]">
                  {perk.title}
                </div>
                <div className="text-[11.5px] leading-snug text-muted-foreground">
                  {perk.desc}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {backendOAuthConfigured === false && (
        <div className="flex items-start gap-2.5 rounded-2xl bg-amber-500/10 p-4 text-xs text-amber-800 dark:text-amber-300 ring-1 ring-amber-500/20">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <div>
            <strong>Google OAuth keys not set yet.</strong> Add{" "}
            <code className="font-mono">GOOGLE_CLIENT_ID</code>,{" "}
            <code className="font-mono">GOOGLE_CLIENT_SECRET</code>, and{" "}
            <code className="font-mono">NEXTAUTH_SECRET</code> to your FastAPI
            backend environment (or <code className="font-mono">.env.local</code>{" "}
            locally).
          </div>
        </div>
      )}

      {isBlocked && (
        <div className="flex items-start gap-2.5 rounded-2xl bg-rose-500/10 p-4 text-xs text-rose-700 dark:text-rose-300 ring-1 ring-rose-500/20">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <div>Your account has been blocked by the administrator.</div>
        </div>
      )}

      <button
        type="button"
        onClick={() => {
          const nextParam = new URLSearchParams(window.location.search).get(
            "next"
          );
          const callbackUrl =
            nextParam && nextParam.startsWith("/") && !nextParam.startsWith("//")
              ? nextParam
              : "/campus";
          signIn("google", { callbackUrl });
        }}
        className="btn-hive flex w-full py-3 text-sm cursor-pointer"
      >
        <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="currentColor"
            d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81Z"
          />
        </svg>
        <span>Continue with Google</span>
      </button>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11.5px] text-muted-foreground">
        <span>Free for students · No spam</span>
        <Link href="/explore" className="font-medium text-brand-text hover:underline">
          Browse free resources →
        </Link>
      </div>
    </div>
  );
}
