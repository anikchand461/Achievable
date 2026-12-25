import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Award, CheckCircle2, Layers, ShieldCheck } from "lucide-react";

export const metadata: Metadata = {
  title: "How Achievable works",
  description:
    "How resources are reviewed, scored, and organized into shelves on Achievable.",
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 space-y-12">
      <div className="space-y-3">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          How Achievable works.
        </h1>
        <p className="max-w-2xl text-base leading-relaxed text-muted-foreground">
          Great learning resources get shared every day, then lost in bookmarks.
          Achievable keeps the best courses, tools, sheets, and books in one
          calm, searchable library.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl bg-surface p-6 shadow-[var(--shadow-card)] space-y-2.5">
          <ShieldCheck className="h-5 w-5 text-brand-text" />
          <h2 className="text-base font-semibold">Reviewed by a person</h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Every pick is checked before it lands on a shelf. No scraped lists
            or SEO filler.
          </p>
        </div>

        <div className="rounded-2xl bg-surface p-6 shadow-[var(--shadow-card)] space-y-2.5">
          <Award className="h-5 w-5 text-honey-text" />
          <h2 className="text-base font-semibold">Scored out of 9</h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Picks are evaluated for depth, clarity, practical exercises, and
            whether they are still maintained.
          </p>
        </div>

        <div className="rounded-2xl bg-surface p-6 shadow-[var(--shadow-card)] space-y-2.5">
          <Layers className="h-5 w-5 text-emerald-500" />
          <h2 className="text-base font-semibold">Clear pricing tags</h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Every resource is clearly labeled Free, Freemium, or Paid so you
            know what you&apos;re clicking into.
          </p>
        </div>
      </div>

      <section className="rounded-3xl bg-surface p-7 sm:p-9 shadow-[var(--shadow-card)] space-y-5">
        <h2 className="text-xl font-semibold">The 9-point review checklist</h2>
        <div className="grid gap-3 sm:grid-cols-2 text-sm text-muted-foreground">
          {[
            "Teaches real fundamentals or practical workflows",
            "Accurate, up-to-date examples and working links",
            "Low fluff — respects the reader's time",
            "Clear prerequisites and target audience",
            "Honest pricing (free tier or paid value justified)",
            "Recommended by builders who actually used it",
          ].map((item) => (
            <div key={item} className="flex items-start gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
              <span>{item}</span>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap gap-3 pt-2">
          <Link href="/explore" className="btn-hive px-5 py-2.5 text-sm">
            Explore the library
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/submit"
            className="inline-flex items-center rounded-full bg-surface-2 px-5 py-2.5 text-sm font-medium text-foreground shadow-[inset_0_0_0_1px_var(--line)] hover:bg-background"
          >
            Submit a resource
          </Link>
        </div>
      </section>

      <section className="rounded-3xl border border-line bg-surface/80 p-6 sm:p-8 space-y-2.5">
        <h2 className="text-base font-semibold text-foreground">
          Disclaimer &amp; Attribution
        </h2>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Achievable indexes third-party learning resources, documentation,
          hackathons, and question paper archives for educational convenience.
          All external trademarks, materials, and PDFs belong to their
          respective owners. We do not guarantee the completeness, accuracy, or
          official authenticity of third-party materials, and Achievable is not
          officially affiliated with any university or college.
        </p>
      </section>
    </div>
  );
}
