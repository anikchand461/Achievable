"use client";

import { useEffect, useState } from "react";
import { ArrowUpRight, Columns2, EyeOff, ListVideo, PenTool, Play } from "lucide-react";
import type { PlaylistOption } from "@/data/resources";

type SplitRatio = "65-35" | "75-25" | "50-50";

interface LectureWorkspaceProps {
  playlistId: string;
  title: string;
  playlists?: PlaylistOption[];
}

const RATIO_OPTIONS: { id: SplitRatio; label: string; videoCols: string; noteCols: string }[] = [
  { id: "65-35", label: "65 / 35", videoCols: "lg:col-span-8", noteCols: "lg:col-span-4" },
  { id: "75-25", label: "75 / 25", videoCols: "lg:col-span-9", noteCols: "lg:col-span-3" },
  { id: "50-50", label: "50 / 50", videoCols: "lg:col-span-6", noteCols: "lg:col-span-6" },
];

export function LectureWorkspace({ playlistId, title, playlists }: LectureWorkspaceProps) {
  const [playerOpen, setPlayerOpen] = useState(true);
  const [splitOpen, setSplitOpen] = useState(false);
  const [ratio, setRatio] = useState<SplitRatio>("65-35");
  const [activePlaylistId, setActivePlaylistId] = useState(
    playlists?.[0]?.playlistId ?? playlistId
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && splitOpen) {
        setSplitOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [splitOpen]);

  const activeRatio = RATIO_OPTIONS.find((r) => r.id === ratio) ?? RATIO_OPTIONS[0];

  if (!playerOpen) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface-2 p-4">
        <span className="text-xs text-muted-foreground">
          Lecture player closed. Reopen anytime to continue watching inside CampusHive.
        </span>
        <button
          type="button"
          onClick={() => setPlayerOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-1.5 text-xs font-medium text-primary-foreground hover:opacity-95 cursor-pointer"
        >
          <Play className="h-3.5 w-3.5" />
          <span>Reopen Lecture</span>
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs text-muted-foreground">
          Watch inside CampusHive — open Excalidraw side-by-side to take digital notes on your device.
        </span>

        <div className="flex flex-wrap items-center gap-2">
          {splitOpen && (
            <>
              <div className="flex items-center gap-1 rounded-full border border-line bg-surface-2 p-1">
                {RATIO_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setRatio(opt.id)}
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                      ratio === opt.id
                        ? "bg-foreground text-background"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <a
                href="https://excalidraw.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-full border border-line bg-surface-2 px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
              >
                <span>Full Excalidraw</span>
                <ArrowUpRight className="h-3 w-3" />
              </a>
            </>
          )}
          <button
            type="button"
            onClick={() => setSplitOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3.5 py-1.5 text-xs font-medium text-primary-foreground hover:opacity-95 cursor-pointer"
          >
            {splitOpen ? <Columns2 className="h-3.5 w-3.5" /> : <PenTool className="h-3.5 w-3.5" />}
            <span>{splitOpen ? "Close Side Notes" : "Open Side-by-Side Notes"}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setSplitOpen(false);
              setPlayerOpen(false);
            }}
            className="inline-flex items-center gap-1 rounded-full border border-line bg-surface-2 px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground cursor-pointer"
          >
            <EyeOff className="h-3.5 w-3.5" />
            <span>Close Lecture</span>
          </button>
        </div>
      </div>

      {playlists && playlists.length > 1 && (
        <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-line bg-surface-2/70 p-2">
          <span className="inline-flex items-center gap-1 px-2 text-[11px] font-medium text-muted-foreground">
            <ListVideo className="h-3.5 w-3.5 text-brand-text" />
            <span>Subjects:</span>
          </span>
          {playlists.map((pl) => (
            <button
              key={pl.playlistId}
              type="button"
              onClick={() => setActivePlaylistId(pl.playlistId)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                activePlaylistId === pl.playlistId
                  ? "bg-primary text-primary-foreground"
                  : "bg-surface text-muted-foreground hover:text-foreground"
              }`}
            >
              {pl.label}
            </button>
          ))}
        </div>
      )}

      <div className={splitOpen ? "grid grid-cols-1 gap-4 lg:grid-cols-12" : "block"}>
        <div
          className={`min-w-0 overflow-hidden rounded-2xl border border-line bg-black ${
            splitOpen ? activeRatio.videoCols : ""
          }`}
        >
          <iframe
            src={`https://www.youtube.com/embed/videoseries?list=${activePlaylistId}`}
            title={title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="aspect-video w-full h-full min-h-[220px] sm:min-h-[360px]"
          />
        </div>

        {splitOpen && (
          <div
            className={`min-w-0 overflow-hidden rounded-2xl border border-line bg-white ${activeRatio.noteCols}`}
          >
            <iframe
              src="https://excalidraw.com/"
              title="Excalidraw Digital Notes"
              className="h-[380px] sm:h-[440px] lg:h-full min-h-[360px] sm:min-h-[420px] w-full"
            />
          </div>
        )}
      </div>
    </div>
  );
}
