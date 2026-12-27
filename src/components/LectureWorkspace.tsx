"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowUpRight, Columns2, EyeOff, ListVideo, PenTool, Play } from "lucide-react";
import type { PlaylistOption } from "@/data/resources";

type SplitRatio = "65-35" | "75-25" | "50-50";

interface LectureWorkspaceProps {
  playlistId?: string;
  title: string;
  playlists?: PlaylistOption[];
}

const RATIO_OPTIONS: { id: SplitRatio; label: string; videoCols: string; noteCols: string }[] = [
  { id: "65-35", label: "65 / 35", videoCols: "lg:col-span-8", noteCols: "lg:col-span-4" },
  { id: "75-25", label: "75 / 25", videoCols: "lg:col-span-9", noteCols: "lg:col-span-3" },
  { id: "50-50", label: "50 / 50", videoCols: "lg:col-span-6", noteCols: "lg:col-span-6" },
];

export function LectureWorkspace({ playlistId, title, playlists }: LectureWorkspaceProps) {
  const hasMultiplePlaylists = Boolean(playlists && playlists.length > 0);
  const [playerOpen, setPlayerOpen] = useState(!hasMultiplePlaylists);
  const [splitOpen, setSplitOpen] = useState(false);
  const [ratio, setRatio] = useState<SplitRatio>("65-35");
  const [branchFilter, setBranchFilter] = useState<string>("All");
  const [selectedPlaylist, setSelectedPlaylist] = useState<PlaylistOption | null>(() =>
    !hasMultiplePlaylists && playlistId ? { label: title, playlistId } : null
  );

  const availableBranches = useMemo(() => {
    if (!playlists) return [];
    const set = new Set<string>();
    for (const pl of playlists) {
      for (const b of pl.branches ?? []) {
        set.add(b);
      }
    }
    return Array.from(set);
  }, [playlists]);

  const filteredPlaylists = useMemo(() => {
    if (!playlists) return [];
    if (branchFilter === "All") return playlists;
    return playlists.filter(
      (pl) => !pl.branches || pl.branches.includes(branchFilter)
    );
  }, [playlists, branchFilter]);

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
  const activeEmbedId = selectedPlaylist?.playlistId ?? (!hasMultiplePlaylists ? playlistId : undefined);
  const activeYoutubeUrl = activeEmbedId
    ? `https://www.youtube.com/playlist?list=${activeEmbedId}`
    : selectedPlaylist?.url;

  return (
    <div className="space-y-4">
      {hasMultiplePlaylists && playlists && (
        <div className="rounded-2xl border border-line bg-surface-2/70 p-3 sm:p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
              <ListVideo className="h-4 w-4 text-brand-text" />
              <span>Select a Branch &amp; Subject Playlist</span>
            </div>
            {availableBranches.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {["All", ...availableBranches].map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => setBranchFilter(b)}
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                      branchFilter === b
                        ? "bg-primary text-primary-foreground"
                        : "bg-surface text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {b}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {filteredPlaylists.map((pl) => {
              const isSelected =
                Boolean(pl.playlistId) && selectedPlaylist?.playlistId === pl.playlistId;

              if (!pl.playlistId && pl.url) {
                return (
                  <a
                    key={pl.label}
                    href={pl.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex min-w-0 items-center justify-between gap-2 rounded-xl border border-line bg-surface px-3.5 py-2.5 text-left text-xs font-medium text-foreground hover:border-indigo-500/40 hover:text-brand-text transition-colors"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-semibold">{pl.label}</div>
                      {pl.branches && (
                        <div className="truncate text-[10.5px] text-muted-foreground">
                          {pl.branches.join(" · ")}
                        </div>
                      )}
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-surface-2 px-2 py-0.5 text-[10.5px] text-brand-text">
                      <span>YouTube</span>
                      <ArrowUpRight className="h-3 w-3" />
                    </span>
                  </a>
                );
              }

              return (
                <button
                  key={`${pl.label}-${pl.playlistId}`}
                  type="button"
                  onClick={() => {
                    if (isSelected && playerOpen) {
                      setSplitOpen(false);
                      setPlayerOpen(false);
                      setSelectedPlaylist(null);
                    } else {
                      setSelectedPlaylist(pl);
                      setPlayerOpen(true);
                    }
                  }}
                  className={`flex min-w-0 items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-xs transition-colors cursor-pointer ${
                    isSelected
                      ? "border-indigo-500/50 bg-indigo-500/10 text-foreground"
                      : "border-line bg-surface text-foreground hover:border-indigo-500/40"
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-semibold">{pl.label}</div>
                    {pl.branches && (
                      <div className="truncate text-[10.5px] text-muted-foreground">
                        {pl.branches.join(" · ")}
                      </div>
                    )}
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-primary px-2.5 py-0.5 text-[10.5px] font-medium text-primary-foreground">
                    <Play className="h-2.5 w-2.5" />
                    <span>{isSelected && playerOpen ? "Playing" : "Open"}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {!activeEmbedId ? (
        <div className="rounded-2xl border border-dashed border-line bg-surface-2/50 p-6 text-center text-xs text-muted-foreground">
          Click any subject playlist above to open its YouTube playlist player inside CampusHive
          (with video selector &amp; Excalidraw notes).
        </div>
      ) : !playerOpen ? (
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
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-muted-foreground">
              {selectedPlaylist ? (
                <>
                  Now playing <strong className="text-foreground">{selectedPlaylist.label}</strong>{" "}
                  — use the playlist menu (top-right of player) to pick any video.
                </>
              ) : (
                "Watch inside CampusHive — open Excalidraw side-by-side to take digital notes on your device."
              )}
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
              {activeYoutubeUrl && (
                <a
                  href={activeYoutubeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-full border border-line bg-surface-2 px-3 py-1.5 text-xs font-medium text-brand-text hover:underline"
                >
                  <span>Open on YouTube</span>
                  <ArrowUpRight className="h-3 w-3" />
                </a>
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
                  if (hasMultiplePlaylists) {
                    setSelectedPlaylist(null);
                  }
                }}
                className="inline-flex items-center gap-1 rounded-full border border-line bg-surface-2 px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <EyeOff className="h-3.5 w-3.5" />
                <span>Close Lecture</span>
              </button>
            </div>
          </div>

          <div className={splitOpen ? "grid grid-cols-1 gap-4 lg:grid-cols-12" : "block"}>
            <div
              className={`min-w-0 overflow-hidden rounded-2xl border border-line bg-black ${
                splitOpen ? activeRatio.videoCols : ""
              }`}
            >
              <iframe
                src={`https://www.youtube.com/embed/videoseries?list=${activeEmbedId}`}
                title={selectedPlaylist?.label ?? title}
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
      )}
    </div>
  );
}
