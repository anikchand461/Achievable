import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Calendar, Coins, ShieldAlert } from "lucide-react";
import { PROGRAMS } from "@/data/events";
import { GoodFirstIssues } from "@/components/GoodFirstIssues";
import { getServerAuthUser } from "@/lib/owner";

export const metadata: Metadata = {
  title: "Open source programs",
  description:
    "Open source mentorships and fellowship deadlines in one place: GSoC, LFX, Outreachy, MLH Fellowship.",
};

async function ProgramsGate() {
  const user = await getServerAuthUser();

  if (!user?.email || !user.isOwner) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center space-y-4">
        <ShieldAlert className="mx-auto h-8 w-8 text-rose-500" />
        <h1 className="text-2xl font-semibold">Admin access required</h1>
        <p className="text-sm text-muted-foreground">
          This section is restricted to the site administrator.
        </p>
        <Link
          href="/"
          className="inline-flex rounded-full bg-surface px-5 py-2.5 text-sm font-medium shadow-[inset_0_0_0_1px_var(--line)] hover:text-foreground"
        >
          Back to home
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-8">
      <div className="space-y-3">
        <div className="text-xs text-muted-foreground">
          <Link href="/" className="hover:text-foreground">
            Home
          </Link>{" "}
          / Programs
        </div>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Program deadlines in one place
        </h1>
        <p className="max-w-2xl text-base text-muted-foreground">
          Open-source programs and mentorships: what&apos;s open now and when
          the rest usually open, so you can start contributing early.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {PROGRAMS.map((program) => (
          <a
            key={program.id}
            href={program.url}
            target="_blank"
            rel="noopener noreferrer"
            className="card-surface group flex flex-col justify-between rounded-2xl p-6"
          >
            <div>
              <div className="mb-3 flex items-center justify-between gap-2 text-xs">
                <span className="text-muted-foreground">{program.mode}</span>
                <span
                  className={`rounded-full px-2.5 py-0.5 font-medium ${
                    program.status === "Applications open"
                      ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                      : "bg-sky-500/10 text-sky-700 dark:text-sky-300"
                  }`}
                >
                  {program.status}
                </span>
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

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3 text-xs text-muted-foreground">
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
        ))}
      </div>

      <GoodFirstIssues />
    </div>
  );
}

export default function ProgramsPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-12 text-sm text-muted-foreground">
          Checking access...
        </div>
      }
    >
      <ProgramsGate />
    </Suspense>
  );
}
