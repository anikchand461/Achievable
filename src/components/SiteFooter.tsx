"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "@/components/AuthProvider";
import { BrandMark } from "./BrandMark";

export function SiteFooter() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const isAuthed = Boolean(session?.user) && pathname !== "/login";

  if (!isAuthed) {
    return (
      <footer className="mt-16 border-t border-line bg-surface/50">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-2 px-4 py-6 text-xs text-faint sm:flex-row sm:items-center sm:px-6">
          <span>&copy; 2026 CampusHive. All rights reserved.</span>
          <div className="flex flex-wrap items-center gap-4">
            <Link href="/download" className="hover:text-foreground">
              Download Android app
            </Link>
            <span>Sign in required to explore CampusHive.</span>
          </div>
        </div>
      </footer>
    );
  }

  return (
    <footer className="mt-20 border-t border-line bg-surface/50">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="space-y-3">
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
      </div>
    </footer>
  );
}
