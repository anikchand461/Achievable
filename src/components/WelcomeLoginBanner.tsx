"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, BellRing, Sparkles, X } from "lucide-react";
import { LATEST_FEATURE_ANNOUNCEMENT } from "@/lib/feature-announcements";

export function WelcomeLoginBanner() {
  const [user, setUser] = useState<{ name?: string; email?: string } | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active || !data?.user?.email) return;
        const email = String(data.user.email).toLowerCase();
        const welcomedKey = `campushive-welcomed:${email}`;
        const featureKey = `campushive-feature-seen:${email}`;
        const latestId = LATEST_FEATURE_ANNOUNCEMENT?.id;
        const hasUnseenFeature = Boolean(
          latestId && window.localStorage.getItem(featureKey) !== latestId
        );

        if (!window.sessionStorage.getItem(welcomedKey) || hasUnseenFeature) {
          setUser(data.user);
          setVisible(true);
          window.sessionStorage.setItem(welcomedKey, "1");
          if (latestId) {
            window.localStorage.setItem(featureKey, latestId);
          }
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  if (!visible || !user) return null;

  const firstName = (user.name || "there").split(" ")[0];

  return (
    <section className="mx-auto max-w-6xl px-4 pt-6 sm:px-6">
      <div className="animate-pop-in relative overflow-hidden rounded-3xl border border-indigo-500/30 bg-gradient-to-br from-indigo-500/10 via-surface to-emerald-500/10 p-6 sm:p-8 shadow-[var(--shadow-lift)]">
        <button
          onClick={() => setVisible(false)}
          aria-label="Dismiss welcome banner"
          className="absolute right-4 top-4 rounded-full border border-line bg-surface/80 p-1.5 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/15 px-3 py-1 text-xs font-medium text-brand-text">
          <Sparkles className="h-3.5 w-3.5" />
          Welcome to CampusHive
        </div>

        <h2 className="mt-3 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Hey {firstName}, here’s what you can do here
        </h2>
        <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
          Everything you need for college academics, coding prep, and hackathons—organized in one place.
        </p>

        {LATEST_FEATURE_ANNOUNCEMENT && (
          <div className="mt-5 rounded-2xl border border-emerald-500/25 bg-surface/75 p-4 backdrop-blur-sm">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                <BellRing className="h-3 w-3" />
                {LATEST_FEATURE_ANNOUNCEMENT.badge}
              </span>
              <span className="text-sm font-semibold text-foreground">
                {LATEST_FEATURE_ANNOUNCEMENT.title}
              </span>
            </div>
            <p className="mt-1.5 text-xs text-muted-foreground leading-relaxed">
              {LATEST_FEATURE_ANNOUNCEMENT.message}
            </p>
            {LATEST_FEATURE_ANNOUNCEMENT.links.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {LATEST_FEATURE_ANNOUNCEMENT.links.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="inline-flex items-center gap-1 rounded-full border border-line bg-surface-2 px-3 py-1 text-xs font-medium text-foreground hover:border-indigo-500/40 hover:text-brand-text transition-colors"
                  >
                    <span>{item.label}</span>
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
