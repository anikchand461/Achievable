"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bookmark,
  ChevronDown,
  Compass,
  Download,
  GraduationCap,
  LogIn,
  LogOut,
  Menu,
  Moon,
  Search,
  Shield,
  Sun,
  Tag,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { signOut, useSession } from "@/components/AuthProvider";
import { BrandWordmark } from "./BrandMark";
import { useTheme } from "./ThemeProvider";
import { useSaved } from "./SavedProvider";
import { CommandPalette } from "./CommandPalette";
import { OnboardingTour } from "./OnboardingTour";
import { VerifiedBadge } from "./VerifiedBadge";
import {
  isKnownCollege,
  MAJOR_INDIAN_COLLEGES,
  OTHER_COLLEGE_OPTION,
  WEST_BENGAL_COLLEGES,
} from "@/data/colleges";

const PRIMARY_LINKS = [
  { href: "/explore", label: "Explore", tourId: "nav-explore" },
  { href: "/paths", label: "Paths", tourId: "nav-paths" },
  { href: "/library", label: "Library", tourId: "nav-library" },
  { href: "/cheatsheets", label: "Cheat Sheets", tourId: "nav-cheatsheets" },
  { href: "/sgpa", label: "SGPA", tourId: "nav-sgpa" },
  { href: "/hackathons", label: "Hackathons", tourId: "nav-hackathons" },
  { href: "/campus", label: "PYQ Hub", tourId: "nav-campus" },
];

const MORE_LINKS = [
  { href: "/s/hit-makaut", label: "Semester Materials", desc: "NPTEL MOOCs, semester notes & prep" },
  { href: "/research", label: "Research desk", desc: "Faculty, DRDO labs & roadmap" },
  { href: "/fun", label: "Fun & Break Zone", desc: "Typing, chess, music & games" },
  { href: "/news", label: "Tech feed", desc: "Live HN, Dev.to & Lobsters news" },
  { href: "/this-week", label: "This week", desc: "Fresh picks added recently" },
  { href: "/download", label: "Android app", desc: "Download the latest APK" },
  { href: "/about", label: "How it works", desc: "Our curation & review standards" },
];

const ALL_NAV_LINKS = [
  ...PRIMARY_LINKS,
  ...MORE_LINKS.map(({ href, label }) => ({ href, label })),
];

export function SiteHeader() {
  const pathname = usePathname();
  const { data: session, refresh } = useSession();
  const { theme, toggleTheme } = useTheme();
  const { savedSlugs, savedBookmarks } = useSaved();
  const savedCount = savedSlugs.length + savedBookmarks.length;
  const [mobileOpen, setMobileOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);
  const [rollFormOpen, setRollFormOpen] = useState(false);
  const [selectedCollege, setSelectedCollege] = useState("");
  const [customCollege, setCustomCollege] = useState("");
  const [rollInput, setRollInput] = useState("");
  const [rollSaving, setRollSaving] = useState(false);
  const [rollError, setRollError] = useState<string | null>(null);
  const moreRef = useRef<HTMLDivElement>(null);
  const accountRef = useRef<HTMLDivElement>(null);

  const hasRollNumber = Boolean(session?.user?.rollNumber?.trim());
  const hasCollege = Boolean(session?.user?.college?.trim());
  const isVerifiedTick = hasRollNumber && hasCollege;
  const resolvedCollege =
    selectedCollege === OTHER_COLLEGE_OPTION
      ? customCollege.trim()
      : selectedCollege.trim();

  const openVerificationForm = () => {
    const existingCollege = session?.user?.college?.trim() ?? "";
    if (!existingCollege) {
      setSelectedCollege("");
      setCustomCollege("");
    } else if (isKnownCollege(existingCollege)) {
      setSelectedCollege(existingCollege);
      setCustomCollege("");
    } else {
      setSelectedCollege(OTHER_COLLEGE_OPTION);
      setCustomCollege(existingCollege);
    }
    setRollInput(session?.user?.rollNumber ?? "");
    setRollError(null);
    setRollFormOpen(true);
  };

  const handleSaveRollNumber = async (e: React.FormEvent) => {
    e.preventDefault();
    const college = resolvedCollege;
    const value = rollInput.trim();
    if (!college) {
      setRollError(
        selectedCollege === OTHER_COLLEGE_OPTION
          ? "Please enter your college name."
          : "Please select your college (choose Other if not listed)."
      );
      return;
    }
    if (!value) {
      setRollError("Please enter your university roll number.");
      return;
    }
    if (rollSaving) return;
    setRollError(null);
    setRollSaving(true);
    try {
      const res = await fetch("/api/users/roll-number", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ college, rollNumber: value }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setRollError(data?.detail ?? data?.error ?? "Could not save verification details.");
        return;
      }
      await refresh();
      setRollFormOpen(false);
      setSelectedCollege("");
      setCustomCollege("");
      setRollInput("");
    } catch {
      setRollError("Network error while saving verification details.");
    } finally {
      setRollSaving(false);
    }
  };

  const showNav = pathname !== "/login" && Boolean(session?.user);

  useEffect(() => {
    const email = session?.user?.email?.toLowerCase();
    if (!email || pathname === "/login") return;
    try {
      const done = localStorage.getItem(`campushive-tour-done:${email}`);
      if (!done) {
        const timer = window.setTimeout(() => setTourOpen(true), 450);
        return () => window.clearTimeout(timer);
      }
    } catch {
      // ignore storage errors
    }
  }, [session?.user?.email, pathname]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        if (!showNav) return;
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
      if (e.key === "Escape") {
        setMoreOpen(false);
        setAccountOpen(false);
      }
    };
    const onClickOutside = (e: MouseEvent) => {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
      if (accountRef.current && !accountRef.current.contains(e.target as Node)) {
        setAccountOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("mousedown", onClickOutside);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("mousedown", onClickOutside);
    };
  }, [showNav]);

  const moreActive = MORE_LINKS.some(
    (item) => pathname === item.href || pathname.startsWith(item.href)
  );

  const firstName = session?.user?.name?.split(" ")[0] ?? "Account";
  const initials = (session?.user?.name ?? session?.user?.email ?? "A")
    .slice(0, 1)
    .toUpperCase();

  return (
    <>
      <header className="sticky top-0 z-40 px-4 pt-3 sm:px-6">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-2 sm:gap-3 lg:gap-4 rounded-2xl border border-line bg-surface/80 px-3.5 sm:px-5 backdrop-blur-md shadow-[var(--shadow-card)]">
          {/* Left: Brand */}
          <Link
            href="/"
            className="flex items-center shrink-0"
            aria-label="CampusHive home"
          >
            <BrandWordmark className="h-8 sm:h-9 w-auto" />
          </Link>

          {/* Center: Spacious Nav Links */}
          {showNav && (
            <nav className="hidden min-w-0 items-center gap-0.5 xl:gap-1 lg:flex" aria-label="Primary">
              {PRIMARY_LINKS.map((item) => {
                const active =
                  pathname === item.href ||
                  (item.href !== "/" && pathname.startsWith(item.href));
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    data-tour={item.tourId}
                    className={`whitespace-nowrap rounded-full px-2 xl:px-2.5 py-1.5 text-[12px] xl:text-[12.5px] font-medium transition-all duration-200 ${
                      active
                        ? "bg-indigo-500/15 text-foreground ring-1 ring-indigo-500/35"
                        : "text-muted-foreground hover:bg-surface-2 hover:text-foreground"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}

              <div className="relative" ref={moreRef}>
                <button
                  type="button"
                  data-tour="nav-more"
                  onClick={() => {
                    setMoreOpen((v) => !v);
                    setAccountOpen(false);
                  }}
                  aria-expanded={moreOpen}
                  className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 xl:px-2.5 py-1.5 text-[12px] xl:text-[12.5px] font-medium transition-all duration-200 cursor-pointer ${
                    moreActive || moreOpen
                      ? "bg-indigo-500/15 text-foreground ring-1 ring-indigo-500/35"
                      : "text-muted-foreground hover:bg-surface-2 hover:text-foreground"
                  }`}
                >
                  <span>More</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform duration-200 ${
                      moreOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {moreOpen && (
                  <div className="animate-pop-in absolute left-0 top-11 w-64 rounded-2xl border border-line bg-surface/95 p-1.5 backdrop-blur-xl shadow-[var(--shadow-lift)]">
                    {MORE_LINKS.map((item) => (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setMoreOpen(false)}
                        className="block rounded-xl px-3 py-2.5 hover:bg-surface-2 transition-colors"
                      >
                        <div className="text-[13px] font-medium text-foreground">
                          {item.label}
                        </div>
                        <div className="text-[11px] text-muted-foreground">
                          {item.desc}
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </nav>
          )}

          {/* Right: Search, Saved, Glowing CTA, Avatar Menu */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {showNav && (
              <>
                <button
                  type="button"
                  data-tour="nav-search"
                  onClick={() => setPaletteOpen(true)}
                  aria-label="Search CampusHive"
                  className="hidden md:inline-flex h-9 w-36 lg:w-9 lg:justify-center lg:px-0 2xl:w-40 2xl:justify-between 2xl:px-3 items-center justify-between rounded-full border border-line bg-background/60 px-3 text-[12.5px] text-faint hover:border-indigo-500/40 hover:text-foreground transition-all cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2">
                    <Search className="h-3.5 w-3.5" />
                    <span className="lg:hidden 2xl:inline">Search...</span>
                  </span>
                  <kbd className="rounded bg-surface-2 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground lg:hidden 2xl:inline">
                    ⌘K
                  </kbd>
                </button>

                <Link
                  href="/saved"
                  data-tour="nav-saved"
                  aria-label="Saved resources"
                  className="relative inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-background/60 px-3 text-[13px] font-medium text-muted-foreground hover:border-indigo-500/40 hover:text-foreground transition-all"
                >
                  <Bookmark className="h-3.5 w-3.5" />
                  {savedCount > 0 && (
                    <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-brand px-1 text-[11px] font-semibold text-white">
                      {savedCount}
                    </span>
                  )}
                </Link>

                <a
                  href="/download/android"
                  title="Download latest Android APK"
                  aria-label="Download latest Android APK"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-line bg-background/60 text-muted-foreground transition-all hover:border-indigo-500/40 hover:text-foreground"
                >
                  <Download className="h-3.5 w-3.5" />
                </a>

                <Link
                  href="/submit"
                  data-tour="nav-submit"
                  className="hidden sm:inline-flex btn-hive h-9 px-4 text-[13px]"
                >
                  Submit
                </Link>
              </>
            )}

            {session?.user ? (
              <div className="relative hidden sm:block" ref={accountRef}>
                <button
                  type="button"
                  data-tour="nav-account"
                  onClick={() => {
                    setAccountOpen((v) => !v);
                    setMoreOpen(false);
                  }}
                  aria-expanded={accountOpen}
                  className="inline-flex h-9 items-center gap-2 rounded-full border border-line bg-background/70 pl-1.5 pr-3 text-[13px] font-medium text-foreground hover:border-indigo-500/40 transition-all cursor-pointer"
                >
                  <span
                    className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-semibold ${
                      session.user.isOwner
                        ? "bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 ring-1 ring-indigo-500/40"
                        : "bg-surface-2 text-foreground"
                    }`}
                  >
                    {initials}
                  </span>
                  <span className="max-w-20 truncate">{firstName}</span>
                  {isVerifiedTick && <VerifiedBadge size="xs" />}
                  <ChevronDown
                    className={`h-3.5 w-3.5 text-muted-foreground transition-transform duration-200 ${
                      accountOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {accountOpen && (
                  <div className="animate-pop-in absolute right-0 top-11 w-64 rounded-2xl border border-line bg-surface/95 p-2 backdrop-blur-xl shadow-[var(--shadow-lift)]">
                    <div className="border-b border-line px-3 py-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex min-w-0 items-center gap-1.5">
                          <span className="text-[13px] font-semibold text-foreground truncate">
                            {session.user.name ?? firstName}
                          </span>
                          {isVerifiedTick && <VerifiedBadge size="sm" />}
                        </span>
                        {session.user.isOwner && (
                          <span className="rounded-full bg-indigo-500/15 px-2 py-0.5 text-[10px] font-semibold text-indigo-600 dark:text-indigo-300 ring-1 ring-indigo-500/30 shrink-0">
                            Owner
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 truncate text-[11px] text-muted-foreground">
                        {session.user.email}
                      </div>
                      {!rollFormOpen ? (
                        <div className="mt-2 flex items-center justify-between gap-2">
                          {isVerifiedTick ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-2 py-0.5 text-[10px] font-semibold text-brand-text min-w-0">
                              <span className="truncate max-w-[140px]">
                                {session.user.college} · {session.user.rollNumber}
                              </span>
                            </span>
                          ) : (
                            <span className="text-[11px] text-muted-foreground">
                              Add college &amp; roll no.
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={openVerificationForm}
                            className="text-[11px] font-semibold text-brand-text hover:underline cursor-pointer shrink-0"
                          >
                            {isVerifiedTick ? "Edit" : "Verify"}
                          </button>
                        </div>
                      ) : (
                        <form onSubmit={handleSaveRollNumber} className="mt-2 space-y-1.5">
                          <select
                            value={selectedCollege}
                            onChange={(e) => setSelectedCollege(e.target.value)}
                            required
                            className="w-full rounded-lg border border-line bg-background px-2 py-1.5 text-[12px] text-foreground focus:border-brand focus:outline-none"
                          >
                            <option value="">Select your college...</option>
                            <optgroup label="West Bengal Colleges & Universities">
                              {WEST_BENGAL_COLLEGES.map((c) => (
                                <option key={c} value={c}>
                                  {c}
                                </option>
                              ))}
                            </optgroup>
                            <optgroup label="Major Institutes (Other States)">
                              {MAJOR_INDIAN_COLLEGES.map((c) => (
                                <option key={c} value={c}>
                                  {c}
                                </option>
                              ))}
                            </optgroup>
                            <option value={OTHER_COLLEGE_OPTION}>
                              Other (enter manually)
                            </option>
                          </select>
                          <p className="text-[10px] text-faint">
                            Not in list? Select <span className="font-semibold text-foreground">Other</span>.
                          </p>
                          {selectedCollege === OTHER_COLLEGE_OPTION && (
                            <input
                              type="text"
                              value={customCollege}
                              onChange={(e) => setCustomCollege(e.target.value)}
                              placeholder="Enter your college name (required)"
                              maxLength={120}
                              autoFocus
                              required
                              className="w-full rounded-lg border border-line bg-background px-2.5 py-1.5 text-[12px] text-foreground placeholder:text-faint focus:border-brand focus:outline-none"
                            />
                          )}
                          <input
                            type="text"
                            value={rollInput}
                            onChange={(e) => setRollInput(e.target.value)}
                            placeholder="University roll number (required)"
                            maxLength={40}
                            required
                            className="w-full rounded-lg border border-line bg-background px-2.5 py-1.5 text-[12px] text-foreground placeholder:text-faint focus:border-brand focus:outline-none"
                          />
                          {rollError && (
                            <p className="text-[11px] text-rose-500">{rollError}</p>
                          )}
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setRollFormOpen(false);
                                setRollError(null);
                              }}
                              className="rounded-full px-2.5 py-1 text-[11px] font-medium text-muted-foreground hover:text-foreground cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              type="submit"
                              disabled={rollSaving || !resolvedCollege || !rollInput.trim()}
                              className="rounded-full bg-brand px-3 py-1 text-[11px] font-semibold text-white hover:opacity-90 disabled:opacity-50 cursor-pointer"
                            >
                              {rollSaving ? "Saving..." : "Save"}
                            </button>
                          </div>
                        </form>
                      )}
                    </div>

                    <div className="py-1.5 space-y-0.5">
                      {session.user.isOwner && (
                        <>
                          <Link
                            href="/admin"
                            onClick={() => setAccountOpen(false)}
                            className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium text-indigo-600 dark:text-indigo-300 hover:bg-surface-2 transition-colors"
                          >
                            <Shield className="h-4 w-4" />
                            <span>Admin Console</span>
                          </Link>
                          <Link
                            href="/student-deals"
                            onClick={() => setAccountOpen(false)}
                            className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium text-foreground hover:bg-surface-2 transition-colors"
                          >
                            <Tag className="h-4 w-4 text-muted-foreground" />
                            <span>Student Deals</span>
                          </Link>
                          <Link
                            href="/programs"
                            onClick={() => setAccountOpen(false)}
                            className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium text-foreground hover:bg-surface-2 transition-colors"
                          >
                            <Compass className="h-4 w-4 text-muted-foreground" />
                            <span>Programs</span>
                          </Link>
                        </>
                      )}

                      <Link
                        href="/campus"
                        onClick={() => setAccountOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium text-foreground hover:bg-surface-2 transition-colors"
                      >
                        <GraduationCap className="h-4 w-4 text-brand-text" />
                        <span>PYQ Hub</span>
                      </Link>

                      <button
                        type="button"
                        onClick={() => {
                          setAccountOpen(false);
                          setTourOpen(true);
                        }}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium text-foreground hover:bg-surface-2 transition-colors cursor-pointer"
                      >
                        <Compass className="h-4 w-4 text-muted-foreground" />
                        <span>Quick tour</span>
                      </button>

                      <button
                        type="button"
                        onClick={toggleTheme}
                        className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-[13px] font-medium text-foreground hover:bg-surface-2 transition-colors cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-2.5">
                          {theme === "dark" ? (
                            <Sun className="h-4 w-4 text-muted-foreground" />
                          ) : (
                            <Moon className="h-4 w-4 text-muted-foreground" />
                          )}
                          <span>
                            {theme === "dark" ? "Light mode" : "Dark mode"}
                          </span>
                        </span>
                      </button>
                    </div>

                    <div className="border-t border-line pt-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setAccountOpen(false);
                          signOut();
                        }}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                      >
                        <LogOut className="h-4 w-4" />
                        <span>Sign out</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-1.5 sm:gap-2">
                <Link
                  href="/download"
                  className="hidden sm:inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-background/60 px-3 text-xs font-medium text-muted-foreground transition-all hover:border-indigo-500/40 hover:text-foreground"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Android App</span>
                </Link>
                <button
                  type="button"
                  onClick={toggleTheme}
                  aria-label={
                    theme === "dark"
                      ? "Switch to light mode"
                      : "Switch to dark mode"
                  }
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-line bg-background/60 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                >
                  {theme === "dark" ? (
                    <Sun className="h-4 w-4" />
                  ) : (
                    <Moon className="h-4 w-4" />
                  )}
                </button>
                {pathname !== "/login" && (
                  <Link
                    href="/login"
                    className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-full border border-indigo-500/40 bg-indigo-500/12 px-3 sm:px-3.5 text-xs sm:text-[13px] font-medium text-indigo-600 dark:text-indigo-300 hover:bg-indigo-500/20 hover:border-indigo-500/60 transition-colors"
                  >
                    <LogIn className="h-3.5 w-3.5" />
                    <span>Sign in</span>
                  </Link>
                )}
              </div>
            )}

            {showNav && (
              <button
                type="button"
                data-tour="nav-menu"
                onClick={() => setMobileOpen((v) => !v)}
                aria-label="Toggle navigation menu"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-line bg-background/60 text-foreground lg:hidden cursor-pointer"
              >
                {mobileOpen ? (
                  <X className="h-4 w-4" />
                ) : (
                  <Menu className="h-4 w-4" />
                )}
              </button>
            )}
          </div>
        </div>

        {showNav && mobileOpen && (
          <div className="mx-auto mt-2 max-h-[calc(100dvh-6.5rem)] max-w-7xl overflow-y-auto rounded-2xl border border-line bg-surface/95 px-4 py-4 pb-6 backdrop-blur-xl shadow-[var(--shadow-lift)] lg:hidden">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                setPaletteOpen(true);
              }}
              className="mb-3 flex h-10 w-full items-center gap-2 rounded-full border border-line bg-background/60 px-4 text-sm text-faint"
            >
              <Search className="h-4 w-4" />
              <span>Search resources, shelves, hackathons...</span>
            </button>
            <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
              {ALL_NAV_LINKS.map((item) => {
                const active =
                  pathname === item.href ||
                  (item.href !== "/" && pathname.startsWith(item.href));
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
                      active
                        ? "bg-indigo-500/15 text-foreground"
                        : "text-muted-foreground hover:bg-surface-2 hover:text-foreground"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </div>
            <div className="mt-2 flex flex-col gap-1 border-t border-line pt-2">
              {session?.user?.isOwner && (
                <>
                  <Link
                    href="/student-deals"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-xl px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-surface-2 hover:text-foreground"
                  >
                    Student Deals (Admin)
                  </Link>
                  <Link
                    href="/programs"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-xl px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-surface-2 hover:text-foreground"
                  >
                    Programs (Admin)
                  </Link>
                  <Link
                    href="/admin"
                    onClick={() => setMobileOpen(false)}
                    className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-indigo-600 dark:text-indigo-300 hover:bg-surface-2"
                  >
                    <Shield className="h-4 w-4" />
                    <span>Admin Console</span>
                  </Link>
                </>
              )}
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  setTourOpen(true);
                }}
                className="flex items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-medium text-muted-foreground hover:bg-surface-2 hover:text-foreground cursor-pointer"
              >
                <Compass className="h-4 w-4" />
                <span>Quick tour</span>
              </button>
              <button
                type="button"
                onClick={toggleTheme}
                className="flex items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-medium text-muted-foreground hover:bg-surface-2 hover:text-foreground cursor-pointer"
              >
                {theme === "dark" ? (
                  <Sun className="h-4 w-4" />
                ) : (
                  <Moon className="h-4 w-4" />
                )}
                <span>{theme === "dark" ? "Light mode" : "Dark mode"}</span>
              </button>
              {session?.user ? (
                <div className="mt-1 border-t border-line pt-2 space-y-2 px-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-xs font-semibold text-foreground">
                          {session.user.name ?? firstName}
                        </span>
                        {isVerifiedTick && <VerifiedBadge size="xs" />}
                      </div>
                      <div className="truncate text-[11px] text-faint">
                        {session.user.email}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileOpen(false);
                        signOut();
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 cursor-pointer shrink-0"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      <span>Sign out</span>
                    </button>
                  </div>
                  {!rollFormOpen ? (
                    <button
                      type="button"
                      onClick={openVerificationForm}
                      className="text-[11px] font-semibold text-brand-text hover:underline cursor-pointer"
                    >
                      {isVerifiedTick
                        ? `${session.user.college} · Roll: ${session.user.rollNumber} · Edit`
                        : "Add college & roll number for verified tick"}
                    </button>
                  ) : (
                    <form onSubmit={handleSaveRollNumber} className="space-y-1.5">
                      <select
                        value={selectedCollege}
                        onChange={(e) => setSelectedCollege(e.target.value)}
                        required
                        className="w-full rounded-lg border border-line bg-background px-2 py-1.5 text-xs text-foreground focus:border-brand focus:outline-none"
                      >
                        <option value="">Select your college...</option>
                        <optgroup label="West Bengal Colleges & Universities">
                          {WEST_BENGAL_COLLEGES.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </optgroup>
                        <optgroup label="Major Institutes (Other States)">
                          {MAJOR_INDIAN_COLLEGES.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </optgroup>
                        <option value={OTHER_COLLEGE_OPTION}>
                          Other (enter manually)
                        </option>
                      </select>
                      <p className="text-[10px] text-faint">
                        Not in list? Select <span className="font-semibold text-foreground">Other</span>.
                      </p>
                      {selectedCollege === OTHER_COLLEGE_OPTION && (
                        <input
                          type="text"
                          value={customCollege}
                          onChange={(e) => setCustomCollege(e.target.value)}
                          placeholder="Enter your college name (required)"
                          maxLength={120}
                          required
                          className="w-full rounded-lg border border-line bg-background px-2.5 py-1.5 text-xs text-foreground placeholder:text-faint focus:border-brand focus:outline-none"
                        />
                      )}
                      <input
                        type="text"
                        value={rollInput}
                        onChange={(e) => setRollInput(e.target.value)}
                        placeholder="University roll number (required)"
                        maxLength={40}
                        required
                        className="w-full rounded-lg border border-line bg-background px-2.5 py-1.5 text-xs text-foreground placeholder:text-faint focus:border-brand focus:outline-none"
                      />
                      {rollError && (
                        <p className="text-[11px] text-rose-500">{rollError}</p>
                      )}
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setRollFormOpen(false);
                            setRollError(null);
                          }}
                          className="rounded-full px-2.5 py-1 text-[11px] font-medium text-muted-foreground cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={rollSaving || !resolvedCollege || !rollInput.trim()}
                          className="rounded-full bg-brand px-3 py-1 text-[11px] font-semibold text-white disabled:opacity-50 cursor-pointer"
                        >
                          {rollSaving ? "Saving..." : "Save"}
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              ) : (
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-foreground hover:bg-surface-2"
                >
                  <LogIn className="h-4 w-4" />
                  <span>Sign in</span>
                </Link>
              )}
              <Link
                href="/submit"
                onClick={() => setMobileOpen(false)}
                className="mt-2 btn-hive h-10 px-4 text-sm"
              >
                Submit a resource
              </Link>
            </div>
          </div>
        )}
      </header>

      {showNav && (
        <>
          <CommandPalette
            open={paletteOpen}
            onClose={() => setPaletteOpen(false)}
          />
          <OnboardingTour
            userEmail={session?.user?.email}
            isOwner={Boolean(session?.user?.isOwner)}
            open={tourOpen}
            onClose={() => setTourOpen(false)}
          />
        </>
      )}
    </>
  );
}
