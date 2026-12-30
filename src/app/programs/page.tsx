import type { Metadata } from "next";
import Link from "next/link";
import { PROGRAMS } from "@/data/events";
import { GoodFirstIssues } from "@/components/GoodFirstIssues";
import { ProgramsGrid } from "@/components/ProgramsGrid";

export const metadata: Metadata = {
  title: "Open source programs",
  description:
    "Open source mentorships and fellowship deadlines in one place: NSoC, WSoC, WoC, Resourcio, GSSoC, GSoC, LFX, Outreachy, MLH Fellowship.",
};

export default function ProgramsPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-8">
      <div className="space-y-3">
        <div className="text-xs text-muted-foreground">
          <Link href="/" className="hover:text-foreground">
            Home
          </Link>{" "}
          / Open Source
        </div>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Open-source programs &amp; mentorships
        </h1>
        <p className="max-w-2xl text-base text-muted-foreground">
          Community cohorts and global fellowships in one place: what&apos;s
          open now and when seasonal programs usually open, so you can start
          contributing early.
        </p>
      </div>

      <ProgramsGrid initialPrograms={PROGRAMS} />

      <GoodFirstIssues />
    </div>
  );
}
