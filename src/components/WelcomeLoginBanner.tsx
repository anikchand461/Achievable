"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BookOpen, GraduationCap, Sparkles, Trophy, X } from "lucide-react";

export function WelcomeLoginBanner() {
  const [user, setUser] = useState<{ name?: string; email?: string } | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active || !data?.user?.email) return;
        const key = `campushive-welcomed:${String(data.user.email).toLowerCase()}`;
        if (!window.sessionStorage.getItem(key)) {
          setUser(data.user);
          setVisible(true);
          window.sessionStorage.setItem(key, "1");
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
          className="absolute right-4 top-4 rounded-full border border-line bg-surface/80 p-1.5 text-muted-foreground hover:text-foreground transition-colors"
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
      </div>
    </section>
  );
}
