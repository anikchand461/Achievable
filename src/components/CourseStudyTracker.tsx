"use client";

import { useEffect, useState } from "react";
import { BookMarked, CheckCircle2, Download, Minus, Plus } from "lucide-react";

interface CourseStudyTrackerProps {
  slug: string;
  title: string;
  totalLectures?: number;
}

export function CourseStudyTracker({
  slug,
  title,
  totalLectures,
}: CourseStudyTrackerProps) {
  const [completed, setCompleted] = useState(0);
  const [note, setNote] = useState("");
  const [savedNotice, setSavedNotice] = useState(false);

  const progKey = `campushive-course-progress:${slug}`;
  const noteKey = `campushive-course-note:${slug}`;

  useEffect(() => {
    try {
      const rawProg = window.localStorage.getItem(progKey);
      if (rawProg) setCompleted(Math.max(0, Number(rawProg) || 0));
      const rawNote = window.localStorage.getItem(noteKey);
      if (rawNote) setNote(rawNote);
    } catch {
      // ignore storage errors
    }
  }, [progKey, noteKey]);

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

  const handleNoteChange = (val: string) => {
    setNote(val);
    try {
      window.localStorage.setItem(noteKey, val);
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 1200);
    } catch {
      // ignore storage errors
    }
  };

  const exportNotes = () => {
    const content = `# ${title} — Personal Study Notes\n\nProgress: ${completed}${totalLectures ? ` / ${totalLectures} lectures` : " lectures"}\n\n${note}`;
    const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${slug}-notes.md`;
    a.click();
    URL.revokeObjectURL(url);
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

      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BookMarked className="h-4 w-4 text-brand-text" />
            <span className="text-sm font-semibold text-foreground">
              Personal Study Notes
            </span>
            <span className="text-[11px] text-muted-foreground">
              {savedNotice ? "Saved locally!" : "Stored on your device ($0 server)"}
            </span>
          </div>

          <button
            type="button"
            onClick={exportNotes}
            className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1 text-xs font-medium text-foreground hover:border-indigo-500/40 cursor-pointer"
          >
            <Download className="h-3 w-3" />
            <span>Export .md</span>
          </button>
        </div>

        <textarea
          value={note}
          onChange={(e) => handleNoteChange(e.target.value)}
          rows={4}
          placeholder="Write key timestamps, formulas, or reminders for this course (saved locally in your browser)..."
          className="w-full rounded-xl border border-line bg-surface p-3 text-xs leading-relaxed text-foreground placeholder:text-muted-foreground focus:border-indigo-500 focus:outline-none"
        />
      </div>
    </div>
  );
}
