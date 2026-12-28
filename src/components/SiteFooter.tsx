"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { useSession } from "@/components/AuthProvider";
import { BrandMark } from "./BrandMark";

const GITHUB_REPO_URL = "https://github.com/sujitkr268/Achievable";

function GitHubMark({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M12 1.5C6.2 1.5 1.5 6.2 1.5 12c0 4.64 3.01 8.58 7.18 9.97.53.1.72-.23.72-.51 0-.25-.01-1.08-.01-1.96-2.92.63-3.54-1.24-3.54-1.24-.48-1.21-1.17-1.53-1.17-1.53-.95-.65.07-.64.07-.64 1.06.07 1.61 1.08 1.61 1.08.94 1.61 2.46 1.14 3.06.87.09-.68.37-1.14.67-1.4-2.33-.26-4.78-1.17-4.78-5.19 0-1.15.41-2.09 1.08-2.82-.11-.27-.47-1.33.1-2.78 0 0 .88-.28 2.89 1.08a10.04 10.04 0 0 1 5.26 0c2.01-1.36 2.89-1.08 2.89-1.08.57 1.45.21 2.51.1 2.78.67.73 1.08 1.67 1.08 2.82 0 4.03-2.46 4.92-4.8 5.18.38.33.71.97.71 1.96 0 1.42-.01 2.56-.01 2.91 0 .28.19.62.73.51A10.51 10.51 0 0 0 22.5 12C22.5 6.2 17.8 1.5 12 1.5Z" />
    </svg>
  );
}

export function SiteFooter() {
  const pathname = usePathname();
  const { data: session } = useSession();

  if (pathname === "/login") {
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
              <GitHubMark className="h-3.5 w-3.5 text-foreground" />
              <span>Contribute on GitHub</span>
            </a>
            <span>Sign in required to explore CampusHive.</span>
          </div>
        </div>
      </footer>
    );
  }

  if (pathname !== "/") {
    return null;
  }

  return (
    <footer className="relative mt-20 overflow-hidden bg-gradient-to-b from-transparent via-surface/40 to-surface/85">
      {/* Soft gradient hairline that fades at both edges */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-line to-transparent"
      />
      {/* Subtle wide ambient radial wash across the footer */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_75%_55%_at_50%_100%,rgba(99,102,241,0.14),transparent_70%)] dark:bg-[radial-gradient(ellipse_75%_55%_at_50%_100%,rgba(99,102,241,0.16),transparent_70%)]"
      />

      <div className="relative mx-auto max-w-6xl px-4 pt-14 pb-0 sm:px-6">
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
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-surface-2 text-foreground ring-1 ring-line">
                <GitHubMark className="h-4.5 w-4.5" />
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
                <GitHubMark className="h-3.5 w-3.5 text-foreground" />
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

        {/* Integrated Full-Width Melted Wordmark */}
        <div className="relative mt-6 select-none text-center [mask-image:linear-gradient(to_bottom,rgba(0,0,0,0.85)_0%,rgba(0,0,0,0.35)_58%,transparent_98%)]">
          <Link
            href="/"
            aria-label="CampusHive Home"
            className="group relative inline-block w-full"
          >
            <span className="animate-footer-wordmark block bg-gradient-to-r from-foreground/20 via-indigo-500/55 via-violet-500/50 to-foreground/20 bg-clip-text text-[clamp(3.3rem,14.2vw,10.75rem)] font-black leading-[0.8] tracking-[-0.045em] text-transparent transition-all duration-500 group-hover:via-indigo-500/75 dark:from-white/15 dark:via-indigo-400/50 dark:via-cyan-300/40 dark:to-white/15 dark:group-hover:via-indigo-300/70">
              CampusHive
            </span>
          </Link>
        </div>
      </div>
    </footer>
  );
}
