"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { ArrowUpRight, Gamepad2, Sparkles, X } from "lucide-react";
import funNewsThumbnails from "@/data/fun-news-thumbnails.json";

const FUN_THUMBNAILS = funNewsThumbnails.fun as Record<string, string | undefined>;

interface FunApp {
  id: string;
  title: string;
  tagline: string;
  badge: string;
  url: string;
}

const FUN_APPS: FunApp[] = [
  {
    id: "moodist",
    title: "Moodist Ambient Sounds",
    tagline: "Rain, cafe & focus sound mixer for study breaks",
    badge: "Audio",
    url: "https://moodist.mvze.net/",
  },
  {
    id: "music-lab",
    title: "Chrome Music Lab",
    tagline: "Interactive synth, beat maker & sound-wave playground",
    badge: "Music",
    url: "https://musiclab.chromeexperiments.com/",
  },
  {
    id: "hexgl",
    title: "HexGL 3D Racing",
    tagline: "Futuristic open-source 3D WebGL racing game",
    badge: "3D Game",
    url: "https://hexgl.bkcore.com/play/",
  },
];

export default function FunZonePage() {
  const [activeApp, setActiveApp] = useState<FunApp | null>(null);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-8">
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Link href="/" className="hover:text-foreground">
            Home
          </Link>
          <span>/</span>
          <span className="text-foreground">Fun</span>
        </div>

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-2">
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              Fun &amp; Break Zone
            </h1>
            <p className="max-w-2xl text-sm text-muted-foreground sm:text-base">
              Free, open-source games, typing tests, music labs, and ambient
              soundscapes to recharge between study sessions.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-medium text-brand-text">
            <Gamepad2 className="h-3.5 w-3.5" />
            Zero Ads · Open Source
          </span>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {FUN_APPS.map((app) => {
          const thumb = FUN_THUMBNAILS[app.id];
          return (
          <button
            key={app.id}
            type="button"
            onClick={() => setActiveApp(app)}
            className="card-surface group flex flex-col justify-between overflow-hidden rounded-2xl p-5 text-left cursor-pointer"
          >
            <div>
              {thumb && (
                <div className="-mx-5 -mt-5 mb-4 h-36 overflow-hidden border-b border-line bg-surface-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={thumb}
                    alt={app.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
              )}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-indigo-500/10 px-2.5 py-0.5 text-[11px] font-medium text-brand-text">
                    {app.badge}
                  </span>
                  <Sparkles className="h-3.5 w-3.5 text-muted-foreground group-hover:text-amber-400" />
                </div>
                <h2 className="text-base font-semibold text-foreground group-hover:text-brand-text">
                  {app.title}
                </h2>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {app.tagline}
                </p>
              </div>
            </div>
            <div className="mt-4 border-t border-line/60 pt-3 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
              Launch Inside CampusHive →
            </div>
          </button>
          );
        })}
      </div>

      {activeApp &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
            onClick={() => setActiveApp(null)}
          >
            <div
              className="animate-pop-in flex h-[90dvh] sm:h-[85vh] w-full max-w-5xl flex-col rounded-2xl sm:rounded-3xl border border-line bg-surface p-3.5 sm:p-5 shadow-[var(--shadow-lift)] space-y-3 sm:space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs font-medium text-brand-text">
                    {activeApp.badge} · Open Source
                  </div>
                  <h2 className="truncate text-lg font-semibold text-foreground">
                    {activeApp.title}
                  </h2>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href={activeApp.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-full bg-primary px-3.5 py-1.5 text-xs font-medium text-primary-foreground"
                  >
                    <span>Open Full Screen</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                  <button
                    type="button"
                    onClick={() => setActiveApp(null)}
                    aria-label="Close app"
                    className="rounded-full border border-line bg-surface-2 p-1.5 text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <iframe
                src={activeApp.url}
                title={activeApp.title}
                className="w-full flex-1 rounded-2xl border border-line bg-black"
              />
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
