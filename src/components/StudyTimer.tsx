"use client";

import { useEffect, useState } from "react";
import { Pause, Play, RotateCcw, SlidersHorizontal, Timer, X } from "lucide-react";

const DEFAULT_FOCUS_MINS = 25;
const DEFAULT_BREAK_MINS = 5;
const STORAGE_KEY = "campushive-pomodoro-prefs";
const FOCUS_PRESETS = [15, 25, 45, 60];
const BREAK_PRESETS = [5, 10, 15];

function clampMinutes(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.min(max, Math.max(min, Math.round(val)));
}

export function StudyTimer() {
  const [open, setOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [mode, setMode] = useState<"focus" | "break">("focus");
  const [focusMins, setFocusMins] = useState(DEFAULT_FOCUS_MINS);
  const [breakMins, setBreakMins] = useState(DEFAULT_BREAK_MINS);
  const [secondsLeft, setSecondsLeft] = useState(DEFAULT_FOCUS_MINS * 60);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    const id = window.setTimeout(() => {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (!raw) return;
        const parsed = JSON.parse(raw) as { focusMins?: number; breakMins?: number };
        const f = clampMinutes(parsed.focusMins ?? DEFAULT_FOCUS_MINS, 1, 180);
        const b = clampMinutes(parsed.breakMins ?? DEFAULT_BREAK_MINS, 1, 60);
        setFocusMins(f);
        setBreakMins(b);
        setSecondsLeft(f * 60);
      } catch {
        // ignore storage errors
      }
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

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

  const savePrefs = (nextFocus: number, nextBreak: number) => {
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ focusMins: nextFocus, breakMins: nextBreak })
      );
    } catch {
      // ignore storage errors
    }
  };

  const updateDuration = (target: "focus" | "break", rawValue: number) => {
    const clamped =
      target === "focus"
        ? clampMinutes(rawValue, 1, 180)
        : clampMinutes(rawValue, 1, 60);
    const nextFocus = target === "focus" ? clamped : focusMins;
    const nextBreak = target === "break" ? clamped : breakMins;

    setFocusMins(nextFocus);
    setBreakMins(nextBreak);
    savePrefs(nextFocus, nextBreak);

    if (mode === target && !running) {
      setSecondsLeft(clamped * 60);
    }
  };

  const switchMode = (next: "focus" | "break") => {
    setRunning(false);
    setMode(next);
    setSecondsLeft((next === "focus" ? focusMins : breakMins) * 60);
  };

  const reset = () => {
    setRunning(false);
    setSecondsLeft((mode === "focus" ? focusMins : breakMins) * 60);
  };

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");
  const activePresets = mode === "focus" ? FOCUS_PRESETS : BREAK_PRESETS;
  const activeMinutes = mode === "focus" ? focusMins : breakMins;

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
    <div className="fixed bottom-4 left-4 z-40 w-72 max-w-[calc(100vw-2rem)] rounded-2xl border border-line bg-surface/95 p-4 shadow-[var(--shadow-lift)] backdrop-blur-xl space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
          <Timer className="h-3.5 w-3.5 text-brand-text" />
          <span>Study Timer</span>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setSettingsOpen((s) => !s)}
            aria-label="Customize timer duration"
            aria-expanded={settingsOpen}
            className={`rounded-full p-1 transition-colors cursor-pointer ${
              settingsOpen
                ? "bg-surface-2 text-brand-text"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Minimize study timer"
            className="rounded-full p-1 text-muted-foreground hover:text-foreground cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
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
            {m === "focus" ? `Focus ${focusMins}m` : `Break ${breakMins}m`}
          </button>
        ))}
      </div>

      <div className="text-center font-mono text-3xl font-bold tracking-tight text-foreground">
        {mins}:{secs}
      </div>

      {settingsOpen && (
        <div className="rounded-xl border border-line bg-surface-2/80 p-2.5 space-y-2">
          <div className="flex items-center justify-between text-[11px] text-muted-foreground">
            <span className="font-medium text-foreground capitalize">
              {mode} minutes
            </span>
            <div className="flex items-center gap-1">
              <input
                type="number"
                min={1}
                max={mode === "focus" ? 180 : 60}
                value={activeMinutes}
                onChange={(e) => {
                  const n = Number(e.target.value);
                  if (Number.isFinite(n) && n >= 1) {
                    updateDuration(mode, n);
                  }
                }}
                aria-label={`${mode} minutes`}
                className="w-14 rounded-lg border border-line bg-surface px-2 py-0.5 text-center font-mono text-xs text-foreground focus:border-indigo-500 focus:outline-none"
              />
              <span>min</span>
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {activePresets.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => updateDuration(mode, preset)}
                className={`flex-1 rounded-full px-2 py-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                  activeMinutes === preset
                    ? "bg-indigo-500/20 text-brand-text ring-1 ring-indigo-500/40"
                    : "border border-line bg-surface text-muted-foreground hover:text-foreground"
                }`}
              >
                {preset}m
              </button>
            ))}
          </div>
        </div>
      )}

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
