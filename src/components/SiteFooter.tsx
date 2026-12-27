"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { useSession } from "@/components/AuthProvider";
import { BrandMark } from "./BrandMark";

const GITHUB_REPO_URL = "https://github.com/sujitkr268/Achievable";

export function SiteFooter() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const showFullFooter = pathname !== "/login";

  if (!showFullFooter) {
    return (
      <footer className="mt-16 border-t border-line bg-surface/50">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-2 px-4 py-6 text-xs text-faint sm:flex-row sm:items-center sm:px-6">
          <span>&copy; 2026 CampusHive. All rights reserved.</span>
          <div className="flex flex-wrap items-center gap-4">
            <Link href="/download" className="hover:text-foreground">
              Download Android app
            </Link>
            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 hover:text-foreground transition-colors"
            >
              <span className="inline-flex h-4 w-4 items-center justify-center rounded bg-white p-0.5 ring-1 ring-black/10">
                <Image
                  src="/github.png"
                  alt="GitHub"
                  width={12}
                  height={12}
                  className="h-3 w-3"
                />
              </span>
              <span>Contribute on GitHub</span>
            </a>
            <span>Sign in required to explore CampusHive.</span>
          </div>
        </div>
      </footer>
    );
  }

  return (
    <footer className="mt-20 border-t border-line bg-surface/50">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-10 sm:grid-cols-2 md:grid-cols-4">
          <div className="space-y-3.5">
            <Link href="/" className="inline-flex items-center gap-2.5 text-[15px] font-semibold">
              <BrandMark className="h-6 w-6" />
              <span>CampusHive</span>
            </Link>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Resources worth your time, hand-picked for students and developers.
            </p>
            <p className="text-xs text-faint">
              Free, freemium, and worth-it paid picks — reviewed before they land on a shelf.
            </p>
            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex w-full max-w-[260px] items-center gap-3 rounded-2xl border border-line bg-background/70 p-2.5 transition-all hover:border-indigo-500/45 hover:bg-surface-2 hover:shadow-sm"
            >
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white shadow-sm ring-1 ring-black/10">
                <Image
                  src="/github.png"
                  alt="GitHub"
                  width={18}
                  height={18}
                  className="h-4.5 w-4.5"
                />
              </span>
              <div className="min-w-0 flex-1 text-left">
                <div className="flex items-center gap-1 text-xs font-semibold text-foreground">
                  <span>Contribute on GitHub</span>
                  <ArrowUpRight className="h-3 w-3 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </div>
                <div className="truncate text-[11px] text-muted-foreground">
                  Star, fork or open a PR
                </div>
              </div>
            </a>
          </div>

          <div>
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-faint">
              Shelves
            </h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <Link href="/s/dsa" className="hover:text-foreground">
                  DSA &amp; Problem Solving
                </Link>
              </li>
              <li>
                <Link href="/s/cs-core" className="hover:text-foreground">
                  CS Core
                </Link>
              </li>
              <li>
                <Link href="/s/system-design" className="hover:text-foreground">
                  System Design
                </Link>
              </li>
              <li>
                <Link href="/s/ai-engineering" className="hover:text-foreground">
                  AI Engineering
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-faint">
              Explore
            </h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <Link href="/explore" className="hover:text-foreground">
                  Everything
                </Link>
              </li>
              <li>
                <Link href="/paths" className="hover:text-foreground">
                  Learning paths
                </Link>
              </li>
              <li>
                <Link href="/campus" className="hover:text-foreground">
                  Campus Hub
                </Link>
              </li>
              <li>
                <Link href="/this-week" className="hover:text-foreground">
                  This week
                </Link>
              </li>
              <li>
                <Link href="/download" className="hover:text-foreground">
                  Download Android app
                </Link>
              </li>
              <li>
                <Link href="/news" className="hover:text-foreground">
                  Tech feed
                </Link>
              </li>
              <li>
                <Link href="/hackathons" className="hover:text-foreground">
                  Hackathons
                </Link>
              </li>
              {session?.user?.isOwner && (
                <li>
                  <Link href="/programs" className="hover:text-foreground">
                    Program deadlines
                  </Link>
                </li>
              )}
            </ul>
          </div>

          <div>
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-faint">
              Contribute
            </h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <Link href="/submit" className="hover:text-foreground">
                  Submit a resource
                </Link>
              </li>
              <li>
                <Link href="/saved" className="hover:text-foreground">
                  Saved picks
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-foreground">
                  How CampusHive works
                </Link>
              </li>
              <li>
                <a
                  href={GITHUB_REPO_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-foreground"
                >
                  GitHub Repository
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 space-y-3 border-t border-line pt-6 text-xs text-faint">
          <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
            <p>
              &copy; 2026 CampusHive. All rights reserved.
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <Link href="/" className="hover:text-foreground">
                Home
              </Link>
              <Link href="/explore" className="hover:text-foreground">
                Explore
              </Link>
              <Link href="/paths" className="hover:text-foreground">
                Paths
              </Link>
              <Link href="/saved" className="hover:text-foreground">
                Saved
              </Link>
              <Link href="/submit" className="hover:text-foreground">
                Submit
              </Link>
              <a
                href={GITHUB_REPO_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Contribute to CampusHive on GitHub"
                className="group inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-foreground transition-all hover:border-indigo-500/45 hover:bg-indigo-500/10"
              >
                <span className="inline-flex h-4.5 w-4.5 items-center justify-center rounded-full bg-white ring-1 ring-black/10">
                  <Image
                    src="/github.png"
                    alt="GitHub"
                    width={12}
                    height={12}
                    className="h-3 w-3"
                  />
                </span>
                <span>Open Source</span>
                <ArrowUpRight className="h-3 w-3 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </a>
            </div>
          </div>

          <p className="max-w-4xl text-[11px] leading-relaxed text-faint/90">
            Disclaimer: CampusHive is an independent educational directory and
            is not officially affiliated with any university or institution.
            External courses, documents, and question papers belong to their
            respective owners—we do not guarantee the accuracy, availability, or
            authenticity of third-party materials.
          </p>
        </div>

        {/* Giant Gradient Wordmark + Horizon Glow (inspired by dotvid.mp4) */}
        <div className="relative mt-10 flex flex-col items-center overflow-hidden pt-2 select-none" aria-hidden="true">
          <div className="pointer-events-none absolute -bottom-10 h-28 w-72 sm:w-[460px] rounded-full bg-gradient-to-r from-indigo-500/25 via-violet-500/25 to-fuchsia-500/20 blur-3xl" />
          <div className="text-center text-5xl font-extrabold tracking-[-0.04em] sm:text-7xl md:text-8xl leading-none bg-gradient-to-b from-foreground/85 via-foreground/40 to-transparent bg-clip-text text-transparent">
            Campus<span className="bg-gradient-to-b from-indigo-500 via-violet-500/75 to-transparent bg-clip-text text-transparent">Hive</span>
          </div>
          <div className="mt-2 h-px w-48 sm:w-80 bg-gradient-to-r from-transparent via-indigo-500/50 to-transparent" />
        </div>
      </div>
    </footer>
  );
}
