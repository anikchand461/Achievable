import Link from "next/link";
import { BrandMark } from "./BrandMark";

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-line bg-surface/50">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="space-y-3">
            <Link href="/" className="inline-flex items-center gap-2.5 text-[15px] font-semibold">
              <BrandMark className="h-6 w-6" />
              <span>Achievable</span>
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
                <Link href="/hackathons" className="hover:text-foreground">
                  Hackathons
                </Link>
              </li>
              <li>
                <Link href="/programs" className="hover:text-foreground">
                  Program deadlines
                </Link>
              </li>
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
                <Link href="/admin" className="hover:text-foreground">
                  Review queue
                </Link>
              </li>
              <li>
                <Link href="/saved" className="hover:text-foreground">
                  Saved picks
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-foreground">
                  How Achievable works
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-line pt-6 text-xs text-faint sm:flex-row sm:items-center">
          <p>Achievable · Hand-picked for students and devs</p>
          <div className="flex items-center gap-4">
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
      </div>
    </footer>
  );
}
