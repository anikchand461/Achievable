"use client";

import { useState } from "react";
import { Plus } from "lucide-react";

const FAQS = [
  {
    q: "How are resources selected and scored out of 9?",
    a: "Every pick is evaluated across four pillars—signal-to-noise, conceptual depth, clear structure, and active maintenance. Anything padded with fluff or outdated examples is left out.",
  },
  {
    q: "Are all resources on CampusHive free?",
    a: "Most picks are 100% free or open source. When a paid book or platform genuinely earns its keep, we label it clearly as Freemium or Paid right on the card.",
  },
  {
    q: "Why do I sign in with Google to use PYQ Hub For All?",
    a: "Signing in keeps your saved picks and progress synced. Inside PYQ Hub For All, you just select your university, college, and branch once to unlock semester PYQs, MAR tracker, and SGPA tools.",
  },
  {
    q: "How can I recommend a resource or study guide?",
    a: "Click Submit in the navbar and send the title, URL, topic shelf, and a short note. Every submission goes to the review queue before appearing in Explore.",
  },
  {
    q: "Does CampusHive host third-party PDFs or guarantee external accuracy?",
    a: "No. CampusHive is an independent educational directory linking directly to original authors, documentation, and public archives. All materials belong to their respective owners.",
  },
];

export function FaqSection() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <section className="space-y-8">
      <div className="max-w-2xl space-y-2">
        <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-indigo-600 dark:text-indigo-400">
          FAQ
        </div>
        <h2 className="text-2xl font-semibold tracking-[-0.02em] sm:text-3xl">
          Common questions, answered clearly.
        </h2>
        <p className="text-sm text-muted-foreground">
          How curation, scoring, campus verification, and submissions work.
        </p>
      </div>

      <div className="divide-y divide-line rounded-3xl border border-line bg-surface shadow-[var(--shadow-card)]">
        {FAQS.map((item, idx) => {
          const open = openIdx === idx;
          return (
            <div key={item.q} className="px-6 py-5 sm:px-8">
              <button
                type="button"
                aria-expanded={open}
                onClick={() => setOpenIdx(open ? null : idx)}
                className="flex w-full items-center justify-between gap-4 text-left cursor-pointer"
              >
                <span className="text-sm font-semibold text-foreground sm:text-[15px]">
                  {item.q}
                </span>
                <span
                  className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-line bg-surface-2 text-muted-foreground transition-transform duration-200 ${
                    open ? "rotate-45 text-indigo-600 dark:text-indigo-300 border-indigo-500/40" : ""
                  }`}
                >
                  <Plus className="h-3.5 w-3.5" />
                </span>
              </button>

              <div
                className={`grid transition-all duration-300 ease-out ${
                  open ? "grid-rows-[1fr] opacity-100 pt-3" : "grid-rows-[0fr] opacity-0"
                }`}
              >
                <div className="overflow-hidden">
                  <p className="text-sm leading-relaxed text-muted-foreground pr-8">
                    {item.a}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
