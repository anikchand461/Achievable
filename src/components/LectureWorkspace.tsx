"use client";

import { useState } from "react";
import { ArrowUpRight, Columns2, PenTool } from "lucide-react";

interface LectureWorkspaceProps {
  playlistId: string;
  title: string;
}

export function LectureWorkspace({ playlistId, title }: LectureWorkspaceProps) {
  const [splitOpen, setSplitOpen] = useState(false);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs text-muted-foreground">
          Watch inside CampusHive — open Excalidraw side-by-side to take digital notes on your device.
        </span>

        <div className="flex items-center gap-2">
          {splitOpen && (
            <a
              href="https://excalidraw.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-full border border-line bg-surface-2 px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
            >
              <span>Full Excalidraw</span>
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
        </div>
      </div>

      <div className={splitOpen ? "grid gap-4 lg:grid-cols-2" : "block"}>
        <div className="overflow-hidden rounded-2xl border border-line bg-black">
          <iframe
            src={`https://www.youtube.com/embed/videoseries?list=${playlistId}`}
            title={title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="aspect-video w-full h-full min-h-[320px]"
          />
        </div>

        {splitOpen && (
          <div className="overflow-hidden rounded-2xl border border-line bg-white">
            <iframe
              src="https://excalidraw.com/"
              title="Excalidraw Digital Notes"
              className="h-[440px] lg:h-full min-h-[420px] w-full"
            />
          </div>
        )}
      </div>
    </div>
  );
}
