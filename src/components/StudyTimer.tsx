"use client";

import { useEffect, useState } from "react";
import { Pause, Play, RotateCcw, Timer, X } from "lucide-react";

const FOCUS_SECS = 25 * 60;
const BREAK_SECS = 5 * 60;

export function StudyTimer() {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"focus" | "break">("focus");
  const [secondsLeft, setSecondsLeft] = useState(FOCUS_SECS);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  const switchMode = (next: "focus" | "break") => {
    setRunning(false);
    setMode(next);
    setSecondsLeft(next === "focus" ? FOCUS_SECS : BREAK_SECS);
  };

  const reset = () => {
    setRunning(false);
    setSecondsLeft(mode === "focus" ? FOCUS_SECS : BREAK_SECS);
  };

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open study timer"
        className="fixed bottom-4 left-4 z-40 inline-flex items-center gap-2 rounded-full border border-line bg-surface/95 px-3.5 py-2 text-xs font-medium text-foreground shadow-[var(--shadow-lift)] backdrop-blur-md hover:border-indigo-500/40 transition-colors cursor-pointer"
      >
        <Timer className={`h-3.5 w-3.5 ${running ? "text-emerald-500 animate-pulse" : "text-brand-text"}`} />
        <span className="font-mono">{mins}:{secs}</span>
      </button>
    );
  }

  return (
    <div className="fixed bottom-4 left-4 z-40 w-64 rounded-2xl border border-line bg-surface/95 p-4 shadow-[var(--shadow-lift)] backdrop-blur-xl space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
          <Timer className="h-3.5 w-3.5 text-brand-text" />
          <span>Study Timer</span>
        </div>
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Minimize study timer"
          className="rounded-full p-1 text-muted-foreground hover:text-foreground cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="flex gap-1.5 rounded-full bg-surface-2 p-1">
        {(["focus", "break"] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => switchMode(m)}
            className={`flex-1 rounded-full py-1 text-[11px] font-medium capitalize transition-colors cursor-pointer ${
              mode === m
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {m === "focus" ? "Focus 25m" : "Break 5m"}
          </button>
        ))}
      </div>

      <div className="text-center font-mono text-3xl font-bold tracking-tight text-foreground">
        {mins}:{secs}
      </div>

      <div className="flex items-center justify-center gap-2">
        <button
          type="button"
          onClick={() => setRunning((r) => !r)}
          className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-1.5 text-xs font-medium text-primary-foreground hover:opacity-95 cursor-pointer"
        >
          {running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          <span>{running ? "Pause" : "Start"}</span>
        </button>
        <button
          type="button"
          onClick={reset}
          aria-label="Reset timer"
          className="rounded-full border border-line bg-surface-2 p-1.5 text-muted-foreground hover:text-foreground cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
