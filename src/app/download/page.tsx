import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowLeft,
  Download,
  RefreshCw,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import { AppDownload } from "@/components/AppDownload";

export const metadata: Metadata = {
  title: "Download Android app",
  description:
    "Download the latest CampusHive Android APK with automatic in-app updates.",
};

const INSTALL_NOTES = [
  {
    icon: ShieldCheck,
    title: "Install safely",
    desc: "If Android asks, allow installs from your browser or file manager for this one-time APK install.",
  },
  {
    icon: RefreshCw,
    title: "Stay updated automatically",
    desc: "The app checks GitHub Releases every 2 days and downloads newer APKs silently in the background.",
  },
  {
    icon: Smartphone,
    title: "Requires Android 8+",
    desc: "Built for arm64 Android devices. Your saved resources and account sync with the web app.",
  },
] as const;

export default function DownloadPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6 sm:py-14">
      <div className="mx-auto max-w-2xl space-y-3 text-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-600 dark:text-indigo-300">
          <Download className="h-3.5 w-3.5" />
          <span>CampusHive for Android</span>
        </div>
        <h1 className="text-3xl font-bold tracking-[-0.025em] text-foreground sm:text-4xl">
          Download the app.
        </h1>
        <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
          The latest signed APK is always fetched automatically from GitHub
          Releases — no Play Store, no stale builds.
        </p>
      </div>

      <AppDownload />

      <section className="grid gap-3 sm:grid-cols-3">
        {INSTALL_NOTES.map((note) => {
          const Icon = note.icon;
          return (
            <div
              key={note.title}
              className="rounded-2xl border border-line bg-surface p-5 shadow-[var(--shadow-card)]"
            >
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-600 ring-1 ring-indigo-500/25 dark:text-indigo-300">
                <Icon className="h-4 w-4" />
              </span>
              <h2 className="mt-3 text-sm font-semibold text-foreground">
                {note.title}
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                {note.desc}
              </p>
            </div>
          );
        })}
      </section>

      <div className="text-center">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-text hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to CampusHive</span>
        </Link>
      </div>
    </div>
  );
}
