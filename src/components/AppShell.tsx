"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bookmark,
  BookOpen,
  Calculator,
  Camera,
  ChevronDown,
  Compass,
  Download,
  FileCode2,
  FlaskConical,
  Gamepad2,
  GraduationCap,
  GitBranch,
  Home,
  Info,
  LogIn,
  LogOut,
  Map,
  Menu,
  MessageSquare,
  Moon,
  Newspaper,
  PanelLeftClose,
  PanelLeftOpen,
  PlusCircle,
  Search,
  Shield,
  Sparkles,
  Sun,
  Tag,
  Trophy,
  User,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { signOut, useSession } from "@/components/AuthProvider";
import { BrandMark, BrandWordmark } from "./BrandMark";
import { useTheme } from "./ThemeProvider";
import { useSaved } from "./SavedProvider";
import { CommandPalette } from "./CommandPalette";
import { OnboardingTour } from "./OnboardingTour";
import { VerifiedBadge } from "./VerifiedBadge";
import { OpenInAppBanner } from "./OpenInAppLink";

const PRIMARY_SIDEBAR_LINKS = [
  { href: "/", label: "Dashboard", icon: Home },
  { href: "/explore", label: "Explore", icon: Compass, tourId: "nav-explore" },
  { href: "/paths", label: "Paths", icon: Map, tourId: "nav-paths" },
  { href: "/library", label: "Library", icon: BookOpen, tourId: "nav-library" },
  { href: "/cheatsheets", label: "Cheat Sheets", icon: FileCode2, tourId: "nav-cheatsheets" },
  { href: "/campus", label: "PYQ Hub", icon: GraduationCap, tourId: "nav-campus" },
  { href: "/sgpa", label: "SGPA & Tools", icon: Calculator, tourId: "nav-sgpa" },
  { href: "/hackathons", label: "Hackathons", icon: Trophy, tourId: "nav-hackathons" },
  { href: "/programs", label: "Open Source", icon: GitBranch },
  { href: "/saved", label: "Saved", icon: Bookmark, tourId: "nav-saved" },
];

const MORE_SIDEBAR_LINKS = [
  { href: "/research", label: "Research Desk", icon: FlaskConical },
  { href: "/fun", label: "Fun & Break Zone", icon: Gamepad2 },
  { href: "/news", label: "Tech Feed", icon: Newspaper },
  { href: "/this-week", label: "This Week", icon: Sparkles },
  { href: "/about", label: "How It Works", icon: Info },
];

const PAGE_TITLES: Array<{ match: string; title: string }> = [
  { match: "/explore", title: "Explore Library" },
  { match: "/paths", title: "Learning Paths" },
  { match: "/library", title: "Books & Tech Labs" },
  { match: "/cheatsheets", title: "Cheat Sheets" },
  { match: "/campus", title: "PYQ Hub For All" },
  { match: "/sgpa", title: "SGPA & Attendance" },
  { match: "/hackathons", title: "Hackathons" },
  { match: "/saved", title: "Saved Picks" },
  { match: "/research", title: "Research Desk" },
  { match: "/fun", title: "Fun & Break Zone" },
  { match: "/news", title: "Tech Feed" },
  { match: "/this-week", title: "This Week" },
  { match: "/download", title: "Android App" },
  { match: "/submit", title: "Submit a Pick" },
  { match: "/feedback", title: "Send Feedback" },
  { match: "/about", title: "How CampusHive Works" },
  { match: "/admin", title: "Admin Console" },
  { match: "/student-deals", title: "Student Deals" },
  { match: "/programs", title: "Open Source Programs" },
  { match: "/s/", title: "Topic Shelf" },
  { match: "/r/", title: "Resource Details" },
];

function getPageTitle(pathname: string): string {
  if (pathname === "/") return "Dashboard";
  const found = PAGE_TITLES.find((item) => pathname.startsWith(item.match));
  return found ? found.title : "CampusHive";
}

export function AppShell({
  children,
  footer,
}: {
  children: React.ReactNode;
  footer: React.ReactNode;
}) {
  const pathname = usePathname();
  const { data: session, refresh } = useSession();
  const { theme, toggleTheme } = useTheme();
  const { savedSlugs, savedBookmarks } = useSaved();
  const savedCount = savedSlugs.length + savedBookmarks.length;
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarHovered, setSidebarHovered] = useState(false);
  const [sidebarPinned, setSidebarPinned] = useState(false);
  const [hoverSuppressed, setHoverSuppressed] = useState(false);
  const [moreExpanded, setMoreExpanded] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);
  const [avatarOverride, setAvatarOverride] = useState<string | null>(null);
  const [avatarBroken, setAvatarBroken] = useState(false);
  const [avatarSaving, setAvatarSaving] = useState(false);
  const accountRef = useRef<HTMLDivElement>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  const avatarSrc = avatarOverride ?? session?.user?.image ?? null;
  const isVerifiedTick = Boolean(
    session?.user?.college?.trim() && session?.user?.rollNumber?.trim()
  );

  const handleAvatarFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = async () => {
        const size = 256;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
        setAvatarSaving(true);
        setAvatarBroken(false);
        setAvatarOverride(dataUrl);
        try {
          await fetch("/api/users/avatar", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify({ image: dataUrl }),
          });
          await refresh();
        } finally {
          setAvatarSaving(false);
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const isLoginPage = pathname === "/login";
  const isAuthenticated = Boolean(session?.user);
  const showNav = !isLoginPage && isAuthenticated;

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
        if (!isAuthenticated) return;
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
      if (e.key === "Escape") {
        setAccountOpen(false);
        setMobileOpen(false);
      }
    };
    const onClickOutside = (e: MouseEvent) => {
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
  }, [isAuthenticated]);

  const firstName = session?.user?.name?.split(" ")[0] ?? "Explorer";
  const initials = (session?.user?.name ?? session?.user?.email ?? "C")
    .slice(0, 1)
    .toUpperCase();
  const pageTitle = getPageTitle(pathname);

  const isLinkActive = (href: string) =>
    href === "/"
      ? pathname === "/"
      : pathname === href || pathname.startsWith(`${href}/`);

  const moreActive = MORE_SIDEBAR_LINKS.some((item) => isLinkActive(item.href));

  if (isLoginPage) {
    return (
      <div className="min-h-screen flex flex-col">
        <main id="main" className="flex-1">
          {children}
        </main>
        {footer}
      </div>
    );
  }

  const sidebarExpanded = sidebarPinned || (sidebarHovered && !hoverSuppressed);

  const handleSidebarToggle = () => {
    if (sidebarExpanded) {
      setSidebarPinned(false);
      setSidebarHovered(false);
      setHoverSuppressed(true);
    } else {
      setHoverSuppressed(false);
      setSidebarPinned(true);
    }
  };

  const sidebarContent = (onNavigate?: () => void, collapsed = false) => (
    <div className={`flex h-full flex-col justify-between gap-5 ${collapsed ? "p-2.5 items-center" : "p-4"}`}>
      <div className={`space-y-5 ${collapsed ? "w-full flex flex-col items-center" : ""}`}>
        {/* Brand & User Profile */}
        <div className={`flex flex-col items-center text-center pt-1 pb-2 border-b border-white/10 ${collapsed ? "w-full" : ""}`}>
          <div className={`flex ${collapsed ? "flex-col items-center gap-2" : "items-center justify-between w-full"}`}>
            <Link
              href="/"
              onClick={onNavigate}
              title="CampusHive"
              aria-label="CampusHive home"
              className="flex items-center hover:opacity-90 transition-opacity"
            >
              {collapsed ? (
                <BrandMark className="h-6 w-6 shrink-0" />
              ) : (
                <BrandWordmark tone="dark" className="h-8 w-auto" />
              )}
            </Link>
            {!onNavigate && (
              <button
                type="button"
                onClick={handleSidebarToggle}
                title={sidebarExpanded ? "Collapse sidebar" : "Expand & pin sidebar"}
                aria-label={sidebarExpanded ? "Collapse sidebar" : "Expand & pin sidebar"}
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[#98b0c4] hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
              >
                {sidebarExpanded ? (
                  <PanelLeftClose className="h-4 w-4" />
                ) : (
                  <PanelLeftOpen className="h-4 w-4" />
                )}
              </button>
            )}
          </div>

          <div className={`${collapsed ? "mt-3" : "mt-4"} relative group`}>
            <Link
              href="/profile"
              title="Open Profile & Verification"
              aria-label="Open Profile & Verification"
              className={`block ${collapsed ? "h-10 w-10 p-[2px]" : "h-16 w-16 p-[3px]"} rounded-full bg-gradient-to-br from-[#4b96a6] via-[#367d8d] to-[#7378b8] shadow-[0_10px_24px_rgba(0,0,0,0.35)] transition-all duration-200 hover:scale-[1.03]`}
            >
              <div className={`flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-[#1a2c3d] ${collapsed ? "text-sm" : "text-xl"} font-bold text-white`}>
                {avatarSrc && !avatarBroken ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={avatarSrc}
                    alt={session?.user?.name ?? firstName}
                    referrerPolicy="no-referrer"
                    onError={() => setAvatarBroken(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  initials
                )}
              </div>
            </Link>
            {!collapsed && (
              <button
                type="button"
                onClick={() => avatarInputRef.current?.click()}
                disabled={avatarSaving}
                title="Change profile photo"
                aria-label="Change profile photo"
                className="absolute -bottom-0.5 -right-0.5 inline-flex h-6 w-6 items-center justify-center rounded-full border-2 border-[#203447] bg-[#367d8d] text-white shadow hover:bg-[#4b96a6] transition-colors cursor-pointer"
              >
                <Camera className="h-3 w-3" />
              </button>
            )}
          </div>

          {!collapsed && (
            <>
              <div className="mt-2.5 text-[15px] font-semibold text-white">
                Hi, {firstName}!
              </div>
              <div className="text-[11px] text-[#98b0c4] truncate max-w-[180px]">
                {session?.user?.email ?? "Student Workspace"}
              </div>
            </>
          )}
        </div>

        {/* Primary Nav */}
        <nav className={`space-y-1 ${collapsed ? "w-full flex flex-col items-center" : ""}`} aria-label="Primary Sidebar">
          {PRIMARY_SIDEBAR_LINKS.map((item) => {
            const Icon = item.icon;
            const active = isLinkActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                title={collapsed ? item.label : undefined}
                data-tour={item.tourId}
                onClick={onNavigate}
                className={`flex items-center ${collapsed ? "justify-center h-10 w-10 p-0" : "justify-between gap-2.5 px-3.5 py-2.5"} rounded-2xl text-[13px] font-medium transition-all duration-200 ${
                  active
                    ? "bg-[var(--sidebar-active)] text-[var(--sidebar-active-fg)] shadow-[0_6px_14px_rgba(8,18,28,0.28),inset_0_1px_0_rgba(255,255,255,0.7)] font-semibold"
                    : "text-[#c3d4e2] hover:bg-white/10 hover:text-white"
                }`}
              >
                <span className={`flex items-center ${collapsed ? "justify-center" : "gap-3 min-w-0"}`}>
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      active ? "text-[#2c6876]" : "text-[#8ea9bf]"
                    }`}
                  />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </span>
                {!collapsed && item.href === "/saved" && savedCount > 0 && (
                  <span
                    className={`inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10.5px] font-semibold ${
                      active
                        ? "bg-[#367d8d] text-white"
                        : "bg-white/15 text-white"
                    }`}
                  >
                    {savedCount}
                  </span>
                )}
              </Link>
            );
          })}

          {/* More Links Toggle */}
          {!collapsed ? (
            <div className="pt-1">
              <button
                type="button"
                data-tour="nav-more"
                onClick={() => setMoreExpanded((v) => !v)}
                className={`flex w-full items-center justify-between gap-2.5 rounded-2xl px-3.5 py-2.5 text-[13px] font-medium transition-all cursor-pointer ${
                  moreActive
                    ? "bg-white/14 text-white"
                    : "text-[#c3d4e2] hover:bg-white/10 hover:text-white"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Sparkles className="h-4 w-4 text-[#8ea9bf]" />
                  <span>More Tools</span>
                </span>
                <ChevronDown
                  className={`h-3.5 w-3.5 text-[#8ea9bf] transition-transform duration-200 ${
                    moreExpanded || moreActive ? "rotate-180" : ""
                  }`}
                />
              </button>

              {(moreExpanded || moreActive) && (
                <div className="mt-1 space-y-0.5 pl-3">
                  {MORE_SIDEBAR_LINKS.map((item) => {
                    const Icon = item.icon;
                    const active = isLinkActive(item.href);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={onNavigate}
                        className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-[12.5px] font-medium transition-colors ${
                          active
                            ? "bg-[var(--sidebar-active)] text-[var(--sidebar-active-fg)] font-semibold"
                            : "text-[#a9c0d3] hover:bg-white/10 hover:text-white"
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <div
              title="More Tools (hover to expand)"
              className={`flex h-10 w-10 items-center justify-center rounded-2xl ${
                moreActive ? "bg-white/14 text-white" : "text-[#c3d4e2]"
              }`}
            >
              <Sparkles className="h-4 w-4 text-[#8ea9bf]" />
            </div>
          )}
        </nav>
      </div>

      {/* Bottom Featured Card (matching "Go Premium" card style) */}
      {!collapsed ? (
        <div className="space-y-2.5">
          <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-4 text-center shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
            <div className="mx-auto mb-2 inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#61a8b8] to-[#367d8d] text-white shadow-md">
              <Download className="h-5 w-5" />
            </div>
            <div className="text-[13.5px] font-semibold text-white">
              Android App
            </div>
            <p className="mt-0.5 text-[11px] leading-snug text-[#a5bccf]">
              Pocket PYQs, sheets &amp; offline picks
            </p>
            <Link
              href="/download"
              onClick={onNavigate}
              className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-gradient-to-b from-[#4b96a6] to-[#347786] px-3 py-2 text-xs font-semibold text-white shadow-[0_6px_14px_rgba(0,0,0,0.3),inset_0_1px_0_rgba(255,255,255,0.3)] hover:brightness-110 transition-all"
            >
              <span>Get the APK</span>
            </Link>
          </div>

          <Link
            href="/submit"
            data-tour="nav-submit"
            onClick={onNavigate}
            className="flex items-center justify-center gap-2 rounded-2xl border border-white/12 bg-white/5 px-3 py-2 text-xs font-medium text-[#d5e4ef] hover:bg-white/10 hover:text-white transition-colors"
          >
            <PlusCircle className="h-3.5 w-3.5" />
            <span>Submit a Resource</span>
          </Link>
          <Link
            href="/feedback"
            onClick={onNavigate}
            className="flex items-center justify-center gap-2 rounded-2xl border border-white/12 bg-white/5 px-3 py-2 text-xs font-medium text-[#d5e4ef] hover:bg-white/10 hover:text-white transition-colors"
          >
            <MessageSquare className="h-3.5 w-3.5" />
            <span>Send Feedback</span>
          </Link>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-2">
          <Link
            href="/download"
            title="Android App"
            className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#61a8b8] to-[#367d8d] text-white shadow-md hover:brightness-110 transition-all"
          >
            <Download className="h-4 w-4" />
          </Link>
          <Link
            href="/submit"
            title="Submit a Resource"
            className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-white/12 bg-white/5 text-[#d5e4ef] hover:bg-white/10 hover:text-white transition-colors"
          >
            <PlusCircle className="h-4 w-4" />
          </Link>
          <Link
            href="/feedback"
            title="Send Feedback"
            className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-white/12 bg-white/5 text-[#d5e4ef] hover:bg-white/10 hover:text-white transition-colors"
          >
            <MessageSquare className="h-4 w-4" />
          </Link>
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen p-2.5 sm:p-4 lg:p-6">
      <div className="mx-auto flex max-w-[1440px] gap-4 lg:gap-6 items-start">
        {/* Desktop Hover-to-Open / Toggle Sidebar */}
        {showNav && (
          <aside
            onMouseEnter={() => {
              setHoverSuppressed(false);
              setSidebarHovered(true);
            }}
            onMouseLeave={() => {
              setSidebarHovered(false);
              setHoverSuppressed(false);
            }}
            className={`hidden lg:block shrink-0 sticky top-6 max-h-[calc(100vh-3rem)] overflow-y-auto overflow-x-hidden rounded-[28px] sidebar-shell transition-[width] duration-300 ease-in-out ${
              sidebarExpanded ? "w-64" : "w-[72px]"
            }`}
          >
            {sidebarContent(undefined, !sidebarExpanded)}
          </aside>
        )}

        {/* Main Dashboard Canvas */}
        <div className="min-w-0 flex-1 rounded-[28px] border border-[var(--border)] bg-surface/90 shadow-[var(--shadow-card)] flex flex-col min-h-[calc(100vh-2rem)] sm:min-h-[calc(100vh-3rem)]">
          {/* Top Bar */}
          <header className="sticky top-0 z-30 flex items-center justify-between gap-3 rounded-t-[28px] border-b border-line bg-surface/80 px-4 py-3.5 sm:px-7 backdrop-blur-xl">
            <div className="flex items-center gap-3 min-w-0">
              {showNav ? (
                <button
                  type="button"
                  data-tour="nav-menu"
                  onClick={() => setMobileOpen(true)}
                  aria-label="Open navigation menu"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full neu-pill text-foreground lg:hidden cursor-pointer shrink-0"
                >
                  <Menu className="h-4 w-4" />
                </button>
              ) : (
                <Link
                  href="/"
                  className="flex items-center shrink-0"
                  aria-label="CampusHive home"
                >
                  <BrandWordmark className="h-8 w-auto" />
                </Link>
              )}
              {showNav && (
                <div className="min-w-0">
                  <h1 className="truncate text-lg sm:text-xl font-bold tracking-tight text-foreground">
                    {pageTitle}
                  </h1>
                </div>
              )}
            </div>

            {/* Center Search Pill */}
            {isAuthenticated ? (
              <button
                type="button"
                data-tour="nav-search"
                onClick={() => setPaletteOpen(true)}
                aria-label="Search CampusHive"
                className="hidden md:flex h-10 w-full max-w-sm items-center justify-between rounded-full neu-inset px-4 text-[13px] text-muted-foreground hover:text-foreground transition-all cursor-pointer"
              >
                <span className="inline-flex items-center gap-2.5 truncate">
                  <Search className="h-4 w-4 shrink-0 text-faint" />
                  <span className="truncate">
                    Search courses, sheets, PYQs...
                  </span>
                </span>
                <kbd className="rounded-md bg-surface px-1.5 py-0.5 font-mono text-[10.5px] text-faint shadow-xs">
                  ⌘K
                </kbd>
              </button>
            ) : (
              <div className="hidden md:flex items-center gap-2 rounded-full neu-inset px-4 py-2 text-xs text-muted-foreground">
                <Compass className="h-3.5 w-3.5 text-brand-text" />
                <span>Curated student engineering library</span>
              </div>
            )}

            {/* Right Action Icons */}
            <div className="flex items-center gap-2 shrink-0">
              {isAuthenticated && (
                <button
                  type="button"
                  onClick={() => setPaletteOpen(true)}
                  aria-label="Search"
                  className="inline-flex md:hidden h-10 w-10 items-center justify-center rounded-full neu-pill text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <Search className="h-4 w-4" />
                </button>
              )}

              {isAuthenticated ? (
                <>
                  <Link
                    href="/download"
                    aria-label="Download Android APK"
                    title="Download Android APK"
                    className="inline-flex md:hidden h-10 w-10 items-center justify-center rounded-full neu-pill text-brand-text hover:text-foreground transition-transform hover:-translate-y-0.5"
                  >
                    <Download className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/saved"
                    aria-label="Saved resources"
                    className="relative inline-flex h-10 w-10 items-center justify-center rounded-full neu-pill text-muted-foreground hover:text-foreground transition-transform hover:-translate-y-0.5"
                  >
                    <Bookmark className="h-4 w-4" />
                    {savedCount > 0 && (
                      <span className="absolute -top-1 -right-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-brand px-1 text-[10px] font-bold text-white shadow">
                        {savedCount}
                      </span>
                    )}
                  </Link>
                </>
              ) : (
                <a
                  href="/download/android"
                  aria-label="Download CampusHive Android APK"
                  className="inline-flex h-10 items-center gap-1.5 rounded-full neu-pill px-3 sm:px-3.5 text-xs font-semibold text-brand-text hover:text-foreground transition-transform hover:-translate-y-0.5"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span className="sm:hidden">APK</span>
                  <span className="hidden sm:inline">Android App</span>
                </a>
              )}

              <button
                type="button"
                onClick={toggleTheme}
                aria-label={
                  theme === "dark"
                    ? "Switch to light mode"
                    : "Switch to dark mode"
                }
                className="inline-flex h-10 w-10 items-center justify-center rounded-full neu-pill text-muted-foreground hover:text-foreground transition-transform hover:-translate-y-0.5 cursor-pointer"
              >
                {theme === "dark" ? (
                  <Sun className="h-4 w-4" />
                ) : (
                  <Moon className="h-4 w-4" />
                )}
              </button>

              {session?.user ? (
                <div className="relative" ref={accountRef}>
                  <button
                    type="button"
                    data-tour="nav-account"
                    onClick={() => setAccountOpen((v) => !v)}
                    aria-expanded={accountOpen}
                    className="inline-flex h-10 items-center gap-2 rounded-full neu-pill pl-1.5 pr-3 text-[13px] font-medium text-foreground transition-transform hover:-translate-y-0.5 cursor-pointer"
                  >
                    <span className="inline-flex h-7 w-7 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-[#4b96a6] to-[#367d8d] text-xs font-bold text-white">
                      {avatarSrc && !avatarBroken ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={avatarSrc}
                          alt={session.user.name ?? firstName}
                          referrerPolicy="no-referrer"
                          onError={() => setAvatarBroken(true)}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        initials
                      )}
                    </span>
                    <span className="hidden sm:inline max-w-20 truncate">
                      {firstName}
                    </span>
                    {isVerifiedTick && <VerifiedBadge size="xs" />}
                    <ChevronDown
                      className={`h-3.5 w-3.5 text-muted-foreground transition-transform duration-200 ${
                        accountOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  {accountOpen && (
                    <div className="animate-pop-in absolute right-0 top-12 z-50 w-64 rounded-2xl border border-[var(--border)] bg-surface p-2 shadow-[var(--shadow-lift)]">
                      <div className="border-b border-line px-3 py-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex min-w-0 items-center gap-1.5">
                            <span className="text-[13px] font-semibold text-foreground truncate">
                              {session.user.name ?? firstName}
                            </span>
                            {isVerifiedTick && <VerifiedBadge size="sm" />}
                          </span>
                          {session.user.isOwner && (
                            <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[10px] font-semibold text-brand-text">
                              Owner
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 truncate text-[11px] text-muted-foreground">
                          {session.user.email}
                        </div>
                      </div>

                      <div className="py-1.5 space-y-0.5">
                        <Link
                          href="/profile"
                          onClick={() => setAccountOpen(false)}
                          className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium text-foreground hover:bg-surface-2 transition-colors"
                        >
                          <User className="h-4 w-4 text-brand-text" />
                          <span>Profile &amp; Verification</span>
                        </Link>
                        {session.user.isOwner && (
                          <>
                            <Link
                              href="/admin"
                              onClick={() => setAccountOpen(false)}
                              className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium text-brand-text hover:bg-surface-2 transition-colors"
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
                            avatarInputRef.current?.click();
                          }}
                          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium text-foreground hover:bg-surface-2 transition-colors cursor-pointer"
                        >
                          <Camera className="h-4 w-4 text-muted-foreground" />
                          <span>{avatarSaving ? "Saving photo..." : "Change profile photo"}</span>
                        </button>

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
                <Link
                  href="/login"
                  className="btn-hive h-10 px-4 text-xs sm:text-[13px]"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  <span>Sign in</span>
                </Link>
              )}
            </div>
          </header>

          {/* Android Open-in-App Bar on Mobile Browsers */}
          <OpenInAppBanner pathname={pathname} />

          {/* Main Route Content */}
          <main id="main" className="flex-1">
            {children}
          </main>

          {/* Footer inside canvas */}
          {footer}
        </div>
      </div>

      {/* Mobile Drawer */}
      {showNav && mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full overflow-y-auto sidebar-shell">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close menu"
              className="absolute right-3 top-3 inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
            {sidebarContent(() => setMobileOpen(false))}
          </aside>
        </div>
      )}

      {isAuthenticated && (
        <>
          <input
            ref={avatarInputRef}
            type="file"
            accept="image/*"
            onChange={handleAvatarFileChange}
            className="hidden"
          />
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
    </div>
  );
}
