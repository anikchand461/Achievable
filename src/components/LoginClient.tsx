"use client";

import { useEffect, useState } from "react";
import { signIn, signOut, useSession } from "@/components/AuthProvider";
import Link from "next/link";
import { AlertCircle, Lock, LogOut, ShieldCheck } from "lucide-react";

export function LoginClient({ configured }: { configured: boolean }) {
  const { data: session, status } = useSession();
  const [backendOAuthConfigured, setBackendOAuthConfigured] = useState<
    boolean | null
  >(configured ? true : null);

  useEffect(() => {
    if (configured) return;
    let active = true;
    fetch("/api/health")
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!active) return;
        setBackendOAuthConfigured(Boolean(json?.googleAuthConfigured));
      })
      .catch(() => {
        if (!active) return;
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

  const isBlocked =
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("error") === "blocked";

  return (
    <div className="hero-surface rounded-3xl p-8 sm:p-9 space-y-6">
      <div className="space-y-2.5 text-center">
        <div className="mx-auto inline-flex items-center gap-1.5 rounded-full bg-honey-soft px-3 py-1 text-xs font-medium text-honey-text">
          <Lock className="h-3.5 w-3.5" />
          <span>Curated student workspace</span>
        </div>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          Sign in to CampusHive
        </h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Use your Google account to access CampusHive and sync your activity.
        </p>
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
    </div>
  );
}
