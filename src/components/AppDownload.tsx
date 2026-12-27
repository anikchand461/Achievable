"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowRight,
  Battery,
  Bookmark,
  CheckCircle2,
  Compass,
  Download,
  GitBranch,
  GraduationCap,
  Home,
  PackageCheck,
  RefreshCw,
  Search,
  ShieldCheck,
  Signal,
  Smartphone,
  Sparkles,
  Star,
  Trophy,
  User,
  Wifi,
  WifiOff,
  Zap,
} from "lucide-react";
import { BrandMark } from "./BrandMark";

type ReleaseInfo = {
  version: string | null;
  downloadUrl: string;
  releaseUrl: string;
  sizeBytes: number | null;
  publishedAt: string | null;
  fileName: string;
};

const DEFAULT_RELEASE: ReleaseInfo = {
  version: null,
  downloadUrl: "/download/android",
  releaseUrl: "https://github.com/anikchand461/Achievable/releases",
  sizeBytes: null,
  publishedAt: null,
  fileName: "CampusHive.apk",
};

const FLOW_STEPS = [
  {
    step: "01",
    icon: GitBranch,
    title: "Latest release",
    desc: "The frontend resolves the newest GitHub APK automatically.",
  },
  {
    step: "02",
    icon: Download,
    title: "Direct download",
    desc: "One tap saves CampusHive.apk — no Play Store needed.",
  },
  {
    step: "03",
    icon: PackageCheck,
    title: "Install & sign in",
    desc: "Allow the install, open the app, and continue with Google.",
  },
  {
    step: "04",
    icon: RefreshCw,
    title: "Auto-updates",
    desc: "Checks every 2 days and silently downloads new builds.",
  },
] as const;

const APP_FEATURES = [
  {
    icon: WifiOff,
    title: "Offline-ready cache",
    desc: "Saved shelves stay available with stale-while-revalidate storage.",
  },
  {
    icon: RefreshCw,
    title: "Silent updates",
    desc: "New APKs download in the background every 48 hours.",
  },
  {
    icon: Zap,
    title: "Native Go + Gio",
    desc: "A lightweight, fast Android UI instead of a heavy web wrapper.",
  },
  {
    icon: GraduationCap,
    title: "Campus tools built in",
    desc: "PYQs, SGPA calculator, activity credits, and hackathon radar.",
  },
] as const;

function formatBytes(bytes: number | null): string {
  if (!bytes || bytes <= 0) return "~6.9 MB";
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function useAndroidRelease() {
  const [release, setRelease] = useState<ReleaseInfo>(DEFAULT_RELEASE);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/download/android/info", { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!json) return;
        setRelease((prev) => ({
          version: typeof json.version === "string" ? json.version : prev.version,
          downloadUrl:
            typeof json.downloadUrl === "string"
              ? json.downloadUrl
              : prev.downloadUrl,
          releaseUrl:
            typeof json.releaseUrl === "string"
              ? json.releaseUrl
              : prev.releaseUrl,
          sizeBytes:
            typeof json.sizeBytes === "number" ? json.sizeBytes : prev.sizeBytes,
          publishedAt:
            typeof json.publishedAt === "string"
              ? json.publishedAt
              : prev.publishedAt,
          fileName:
            typeof json.fileName === "string" ? json.fileName : prev.fileName,
        }));
      })
      .catch(() => {
        // Keep the safe default latest-release link.
      });
    return () => controller.abort();
  }, []);

  return release;
}

function DownloadButton({
  release,
  fullWidth = false,
}: {
  release: ReleaseInfo;
  fullWidth?: boolean;
}) {
  const [starting, setStarting] = useState(false);

  return (
    <a
      href={release.downloadUrl}
      download={release.fileName}
      onClick={() => {
        setStarting(true);
        window.setTimeout(() => setStarting(false), 3200);
      }}
      className={`btn-hive px-6 py-3.5 text-sm ${fullWidth ? "w-full" : ""}`}
    >
      <Download className="h-4 w-4" />
      <span>{starting ? "Starting download…" : "Download latest APK"}</span>
    </a>
  );
}

function PhonePreview({
  version,
  hideSideCallouts = false,
  animated = false,
}: {
  version: string | null;
  hideSideCallouts?: boolean;
  animated?: boolean;
}) {
  return (
    <div
      className={`relative mx-auto w-full ${
        hideSideCallouts
          ? "max-w-[240px] sm:max-w-[260px] lg:max-w-[240px] xl:max-w-[268px]"
          : "max-w-[252px] sm:max-w-[272px]"
      } transition-transform duration-500 hover:scale-[1.02] ${
        animated ? "animate-levitate-a" : ""
      }`}
      aria-label="CampusHive Android app preview"
    >
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -inset-10 rounded-full bg-indigo-500/20 blur-3xl ${
          animated ? "animate-pulse-aura" : ""
        }`}
      />

      {/* Floating app-style callouts */}
      {!hideSideCallouts && (
        <>
          <div className="animate-bob-1 pointer-events-none absolute -left-24 top-14 z-20 hidden items-center gap-2 rounded-2xl border border-indigo-500/35 bg-surface/95 px-3 py-2.5 shadow-[0_18px_36px_-10px_rgba(99,102,241,0.4)] backdrop-blur-xl sm:flex">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-600 ring-1 ring-indigo-500/30 dark:text-indigo-300">
              <ShieldCheck className="h-3.5 w-3.5" />
            </span>
            <div className="text-left">
              <div className="text-[10.5px] font-semibold text-foreground">
                Signed APK
              </div>
              <div className="font-mono text-[9px] text-indigo-600 dark:text-indigo-300">
                Latest release
              </div>
            </div>
          </div>

          <div className="animate-bob-2 pointer-events-none absolute -right-20 bottom-24 z-20 hidden items-center gap-2 rounded-2xl border border-emerald-500/35 bg-surface/95 px-3 py-2.5 shadow-[0_18px_36px_-10px_rgba(16,185,129,0.35)] backdrop-blur-xl sm:flex">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 ring-1 ring-emerald-500/30 dark:text-emerald-300">
              <RefreshCw className="h-3.5 w-3.5" />
            </span>
            <div className="text-left">
              <div className="text-[10.5px] font-semibold text-foreground">
                Auto-update
              </div>
              <div className="font-mono text-[9px] text-emerald-600 dark:text-emerald-300">
                every 48h
              </div>
            </div>
          </div>
        </>
      )}

      {/* Phone frame */}
      <div className="relative rounded-[2.6rem] border border-line bg-surface-2/90 p-2.5 shadow-[0_36px_90px_-34px_rgba(15,23,42,0.65)]">
        <div className="relative overflow-hidden rounded-[2.05rem] border border-line bg-background">
          {/* Status bar */}
          <div className="relative flex items-center justify-between px-4 pb-1 pt-3 text-[9px] font-medium text-muted-foreground">
            <span>9:41</span>
            <span
              aria-hidden="true"
              className="absolute left-1/2 top-2 h-4 w-16 -translate-x-1/2 rounded-full bg-foreground/90"
            />
            <span className="flex items-center gap-1">
              <Signal className="h-2.5 w-2.5" />
              <Wifi className="h-2.5 w-2.5" />
              <Battery className="h-3 w-3" />
            </span>
          </div>

          {/* App header */}
          <div className="flex items-center justify-between px-4 pt-3">
            <div className="flex items-center gap-2">
              <BrandMark className="h-5 w-5" />
              <span className="text-[13px] font-semibold tracking-tight text-foreground">
                CampusHive
              </span>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-2 py-1 text-[8px] font-semibold text-indigo-600 dark:text-indigo-300">
              <Smartphone className="h-2.5 w-2.5" />
              {version ?? "Android"}
            </span>
          </div>

          {/* App body */}
          <div className="space-y-3 px-4 pb-3 pt-3.5">
            <div className="space-y-1">
              <div className="text-[10px] font-medium text-faint">
                Your curated library
              </div>
              <div className="text-[15px] font-semibold leading-tight tracking-tight text-foreground">
                Resources worth your time.
              </div>
            </div>

            <div className="flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-2 text-[9px] text-faint">
              <Search className="h-3 w-3 text-indigo-500" />
              <span>Search DSA, PYQs, hackathons…</span>
            </div>

            <div className="flex gap-1.5 overflow-hidden">
              {["All", "DSA", "System Design", "AI"].map((chip, idx) => (
                <span
                  key={chip}
                  className={`shrink-0 rounded-full px-2.5 py-1 text-[8px] font-medium ${
                    idx === 0
                      ? "bg-[#6366F1] text-white"
                      : "border border-line bg-surface text-muted-foreground"
                  }`}
                >
                  {chip}
                </span>
              ))}
            </div>

            <div className="space-y-2">
              {[
                {
                  shelf: "System Design",
                  title: "System Design Primer",
                  meta: "Free · Book",
                  accent: "text-indigo-600 dark:text-indigo-300",
                },
                {
                  shelf: "AI Engineering",
                  title: "Neural Networks: Zero to Hero",
                  meta: "Free · Course",
                  accent: "text-emerald-600 dark:text-emerald-300",
                },
                {
                  shelf: "Campus Hub",
                  title: "2025–26 PYQ Archive",
                  meta: "Synced · PDFs",
                  accent: "text-violet-600 dark:text-violet-300",
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="rounded-2xl border border-line bg-surface p-3"
                >
                  <div className="flex items-center justify-between gap-2 text-[8px]">
                    <span className={`font-medium ${item.accent}`}>
                      {item.shelf}
                    </span>
                    <span className="inline-flex items-center gap-0.5 font-mono text-muted-foreground">
                      <Star className="h-2 w-2 fill-amber-400 text-amber-400" />
                      9/9
                    </span>
                  </div>
                  <div className="mt-1 text-[10.5px] font-semibold leading-snug text-foreground">
                    {item.title}
                  </div>
                  <div className="mt-0.5 text-[8px] text-faint">{item.meta}</div>
                </div>
              ))}
            </div>

            {/* Floating app dock */}
            <div className="flex items-center justify-between rounded-full border border-line bg-surface/95 px-4 py-2 shadow-[0_10px_28px_-12px_rgba(15,23,42,0.35)]">
              {[
                { icon: Home, label: "Home", active: false },
                { icon: Compass, label: "Explore", active: true },
                { icon: GraduationCap, label: "Campus", active: false },
                { icon: Bookmark, label: "Saved", active: false },
                { icon: User, label: "More", active: false },
              ].map(({ icon: Icon, label, active }) => (
                <span
                  key={label}
                  className={`flex flex-col items-center gap-0.5 rounded-full px-1.5 py-1 ${
                    active
                      ? "bg-indigo-500/15 text-indigo-600 dark:text-indigo-300"
                      : "text-muted-foreground"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span className="text-[6.5px] font-medium">{label}</span>
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function AppDownload({
  variant = "section",
}: {
  variant?: "section" | "compact";
}) {
  const release = useAndroidRelease();
  const pathname = usePathname();
  const onDownloadPage = pathname === "/download";
  const versionLabel = release.version ?? "Latest release";

  if (variant === "compact") {
    return (
      <div className="relative overflow-hidden rounded-3xl border border-line bg-surface p-5 shadow-[var(--shadow-card)] sm:p-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full bg-indigo-500/15 blur-2xl"
        />
        <div className="relative space-y-4">
          <div className="flex items-start gap-3">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-indigo-500/15 text-indigo-600 ring-1 ring-indigo-500/25 dark:text-indigo-300">
              <Smartphone className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="text-base font-semibold tracking-tight text-foreground">
                CampusHive for Android
              </h2>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                Download the latest APK directly — the app keeps itself updated
                automatically every 2 days.
              </p>
            </div>
          </div>

          <DownloadButton release={release} fullWidth />

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-faint">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              {versionLabel} · {formatBytes(release.sizeBytes)}
            </span>
            {!onDownloadPage && (
              <Link
                href="/download"
                className="inline-flex items-center gap-1 font-medium text-brand-text hover:underline"
              >
                <span>Preview app &amp; guide</span>
                <ArrowRight className="h-3 w-3" />
              </Link>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <section className="relative overflow-hidden rounded-3xl border border-line bg-surface shadow-[var(--shadow-card)]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-indigo-500/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-28 right-0 h-80 w-80 rounded-full bg-violet-500/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="hero-grid pointer-events-none absolute inset-0 opacity-40"
      />

      <div className="relative grid grid-cols-1 gap-10 p-6 sm:p-8 lg:grid-cols-12 lg:items-center lg:gap-8 lg:p-11">
        <div className="min-w-0 space-y-6 lg:col-span-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-[11px] font-medium text-indigo-600 dark:text-indigo-300">
            <Sparkles className="h-3 w-3" />
            <span>CampusHive for Android</span>
          </div>

          <div className="space-y-3">
            <h2 className="text-2xl font-semibold tracking-[-0.025em] text-foreground sm:text-3xl">
              Download the app.{" "}
              <span className="bg-gradient-to-r from-indigo-600 via-indigo-500 to-violet-500 bg-clip-text text-transparent dark:from-indigo-400 dark:via-indigo-300 dark:to-violet-300">
                Carry the whole hive.
              </span>
            </h2>
            <p className="max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
              The same curated library, campus tools, and hackathon radar —
              packaged as a fast native Android app. Tap once and the newest
              signed APK downloads from GitHub Releases automatically.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <DownloadButton release={release} />
            {!onDownloadPage && (
              <Link
                href="/download"
                className="inline-flex items-center gap-2 rounded-full border border-line bg-background/70 px-5 py-3 text-sm font-medium text-foreground transition-colors hover:border-indigo-500/40 hover:bg-surface-2"
              >
                <span>App preview &amp; guide</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[11.5px] text-faint">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              {versionLabel}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
              Signed APK · arm64
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
              Android 8+ · {formatBytes(release.sizeBytes)}
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {APP_FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <div
                  key={feature.title}
                  className="rounded-2xl border border-line bg-background/70 p-4"
                >
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-600 ring-1 ring-indigo-500/20 dark:text-indigo-300">
                      <Icon className="h-3.5 w-3.5" />
                    </span>
                    <div className="text-xs font-semibold text-foreground">
                      {feature.title}
                    </div>
                  </div>
                  <p className="mt-2 text-[11.5px] leading-relaxed text-muted-foreground">
                    {feature.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        <div className="min-w-0 lg:col-span-6">
          <PhonePreview version={release.version} />

          <div className="mx-auto mt-8 max-w-sm rounded-2xl border border-line bg-background/80 p-3.5 backdrop-blur-xl">
            <div className="flex items-center justify-between gap-3 text-[11px]">
              <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                <Trophy className="h-3.5 w-3.5 text-indigo-500" />
                Android app preview
              </span>
              <a
                href={release.releaseUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-faint transition-colors hover:text-foreground"
              >
                <span>Release notes</span>
                <ArrowRight className="h-3 w-3" />
              </a>
            </div>
            <div className="mt-2.5 flex items-center gap-2 text-[10.5px] text-muted-foreground">
              <span className="rounded-full bg-indigo-500/10 px-2 py-0.5 font-mono text-indigo-600 dark:text-indigo-300">
                {release.fileName}
              </span>
              <span>from GitHub Releases</span>
              <span className="ml-auto inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                auto
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* App download flow diagram */}
      <div className="relative border-t border-line bg-background/50 px-6 py-7 sm:px-8 lg:px-11">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-indigo-600 dark:text-indigo-400">
              Download flow
            </div>
            <h3 className="mt-1 text-sm font-semibold text-foreground sm:text-base">
              From latest release to installed app in four steps.
            </h3>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1 text-[10.5px] font-medium text-muted-foreground">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
            No Play Store dependency
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {FLOW_STEPS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="relative rounded-2xl border border-line bg-surface p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-600 ring-1 ring-indigo-500/25 dark:text-indigo-300">
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="font-mono text-[10px] text-faint">
                    {item.step}
                  </span>
                </div>
                <div className="mt-3 text-xs font-semibold text-foreground">
                  {item.title}
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                  {item.desc}
                </p>
                {idx < FLOW_STEPS.length - 1 && (
                  <ArrowRight
                    aria-hidden="true"
                    className="absolute -right-3 top-1/2 hidden h-4 w-4 -translate-y-1/2 rounded-full bg-surface p-0.5 text-indigo-400 lg:block"
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function HeroPhoneCard() {
  const release = useAndroidRelease();
  const sizeLabel = formatBytes(release.sizeBytes);

  return (
    <div className="hero-surface relative mx-auto flex h-full max-w-md lg:max-w-none flex-col justify-between overflow-hidden rounded-3xl p-5 sm:p-6 text-center space-y-4">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/12 px-2.5 py-1 text-[11px] font-medium text-indigo-600 dark:text-indigo-300">
          <Smartphone className="h-3.5 w-3.5" />
          <span>Android App</span>
        </span>
        <span className="font-mono text-[11px] text-emerald-600 dark:text-emerald-400">
          {release.version ? `${release.version} · ` : ""}
          {sizeLabel}
        </span>
      </div>

      <PhonePreview version={release.version} hideSideCallouts animated />

      <div className="space-y-2.5 pt-1">
        <DownloadButton release={release} fullWidth />
        <div className="flex items-center justify-between text-[11px] text-muted-foreground">
          <span>Signed APK · Android 8+</span>
          <Link
            href="/download"
            className="inline-flex items-center gap-1 font-medium text-brand-text hover:underline"
          >
            <span>App guide</span>
            <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      </div>
    </div>
  );
}
