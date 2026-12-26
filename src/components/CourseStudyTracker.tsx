"use client";

import { useEffect, useState } from "react";
import { ArrowUpRight, CheckCircle2, Minus, PenTool, Plus } from "lucide-react";

interface CourseStudyTrackerProps {
  slug: string;
  title: string;
  totalLectures?: number;
}

export function CourseStudyTracker({
  slug,
  totalLectures,
}: CourseStudyTrackerProps) {
  const [completed, setCompleted] = useState(0);
  const [showSketchpad, setShowSketchpad] = useState(false);

  const progKey = `campushive-course-progress:${slug}`;

  useEffect(() => {
    try {
      const rawProg = window.localStorage.getItem(progKey);
      if (rawProg) setCompleted(Math.max(0, Number(rawProg) || 0));
    } catch {
      // ignore storage errors
    }
  }, [progKey]);

  const updateProgress = (nextVal: number) => {
    const clamped = totalLectures
      ? Math.min(totalLectures, Math.max(0, nextVal))
      : Math.max(0, nextVal);
    setCompleted(clamped);
    try {
      window.localStorage.setItem(progKey, String(clamped));
    } catch {
      // ignore storage errors
    }
  };

  const pct =
    totalLectures && totalLectures > 0
      ? Math.min(100, Math.round((completed / totalLectures) * 100))
      : 0;

  return (
    <div className="rounded-2xl border border-line bg-surface-2 p-5 space-y-5">
      {totalLectures && totalLectures > 0 && (
        <div className="space-y-3 border-b border-line pb-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              <span className="text-sm font-semibold text-foreground">
                Course Progress
              </span>
              <span className="rounded-full bg-emerald-500/10 px-2.5 py-0.5 font-mono text-xs font-medium text-emerald-600 dark:text-emerald-400">
                {completed}/{totalLectures} ({pct}%)
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => updateProgress(completed - 1)}
                aria-label="Decrease completed lectures"
                className="rounded-full border border-line bg-surface p-1.5 text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => updateProgress(completed + 1)}
                className="inline-flex items-center gap-1 rounded-full bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:opacity-95 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Mark Next Done</span>
              </button>
            </div>
          </div>

          <div className="h-2 w-full overflow-hidden rounded-full bg-surface">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      )}

      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <PenTool className="h-4 w-4 text-brand-text" />
            <span className="text-sm font-semibold text-foreground">
              Digital Notes (Excalidraw)
            </span>
            <span className="text-[11px] text-muted-foreground">
              Saved on your own device · $0 server
            </span>
          </div>

          <div className="flex items-center gap-2">
            <a
              href="https://excalidraw.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
            >
              <span>Full Screen</span>
              <ArrowUpRight className="h-3 w-3" />
            </a>
            <button
              type="button"
              onClick={() => setShowSketchpad((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3.5 py-1.5 text-xs font-medium text-primary-foreground hover:opacity-95 cursor-pointer"
            >
              <PenTool className="h-3.5 w-3.5" />
              <span>{showSketchpad ? "Hide Sketchpad" : "Open Sketchpad"}</span>
            </button>
          </div>
        </div>

        {showSketchpad && (
          <iframe
            src="https://excalidraw.com/"
            title="Excalidraw Digital Notes"
            className="h-[520px] w-full rounded-2xl border border-line bg-white"
          />
        )}
      </div>
    </div>
  );
}
