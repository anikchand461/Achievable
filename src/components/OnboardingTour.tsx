"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Compass, X } from "lucide-react";

interface TourStep {
  target: string;
  title: string;
  description: string;
}

const TOUR_STEPS: TourStep[] = [
  {
    target: "nav-explore",
    title: "Explore curated resources",
    description:
      "Browse hand-picked courses, sheets, and tools filtered by topic, type, and pricing.",
  },
  {
    target: "nav-paths",
    title: "Follow learning paths",
    description:
      "Use structured step-by-step roadmaps when you want a clear order instead of guessing.",
  },
  {
    target: "nav-campus",
    title: "Campus Hub",
    description:
      "Check in once with your university roll number to unlock PYQs, activity tracker, and SGPA tools.",
  },
  {
    target: "nav-search",
    title: "Instant search (⌘K)",
    description:
      "Press ⌘K (or Ctrl+K) from anywhere to jump straight to any resource, shelf, or hackathon.",
  },
  {
    target: "nav-saved",
    title: "Your saved picks",
    description:
      "Bookmark cards as you browse and come back to your saved list anytime here.",
  },
  {
    target: "nav-submit",
    title: "Share a resource",
    description:
      "Found something genuinely useful? Submit it here for the review queue.",
  },
];

interface SpotlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

export function OnboardingTour({
  userEmail,
  open,
  onClose,
}: {
  userEmail?: string | null;
  open: boolean;
  onClose: () => void;
}) {
  const [stepIndex, setStepIndex] = useState(0);
  const [rect, setRect] = useState<SpotlightRect | null>(null);
  const [viewport, setViewport] = useState({ width: 1200, height: 800 });

  const visibleSteps = useMemo(() => {
    if (!open || typeof document === "undefined") return TOUR_STEPS;
    const available = TOUR_STEPS.filter((step) => {
      const el = document.querySelector(`[data-tour="${step.target}"]`);
      if (!el) return false;
      const box = el.getBoundingClientRect();
      return box.width > 0 && box.height > 0;
    });
    return available.length > 0 ? available : TOUR_STEPS;
  }, [open]);

  const currentStep = visibleSteps[Math.min(stepIndex, visibleSteps.length - 1)];

  const measure = useCallback(() => {
    if (!open || !currentStep) return;
    setViewport({ width: window.innerWidth, height: window.innerHeight });
    const el = document.querySelector(`[data-tour="${currentStep.target}"]`);
    if (!el) {
      setRect(null);
      return;
    }
    const box = el.getBoundingClientRect();
    if (box.width === 0 || box.height === 0) {
      setRect(null);
      return;
    }
    setRect({
      top: box.top - 4,
      left: box.left - 4,
      width: box.width + 8,
      height: box.height + 8,
    });
  }, [open, currentStep]);

  useEffect(() => {
    if (!open) return;
    const id = window.requestAnimationFrame(() => {
      setStepIndex(0);
    });
    return () => window.cancelAnimationFrame(id);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const id = window.requestAnimationFrame(measure);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.cancelAnimationFrame(id);
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
      window.removeEventListener("keydown", onKey);
    };
  }, [open, measure, onClose]);

  const finish = useCallback(() => {
    if (userEmail && typeof window !== "undefined") {
      try {
        localStorage.setItem(`campushive-tour-done:${userEmail.toLowerCase()}`, "1");
      } catch {
        // ignore storage errors
      }
    }
    onClose();
  }, [userEmail, onClose]);

  if (!open || !currentStep) return null;

  const cardWidth = Math.min(320, viewport.width - 24);
  const anchorX = rect ? rect.left + rect.width / 2 : viewport.width / 2;
  const cardLeft = Math.max(
    12,
    Math.min(anchorX - cardWidth / 2, viewport.width - cardWidth - 12)
  );
  const rawTop = rect ? rect.top + rect.height + 14 : 96;
  const cardTop = Math.max(12, Math.min(rawTop, viewport.height - 230));
  const arrowLeft = Math.max(18, Math.min(anchorX - cardLeft - 7, cardWidth - 30));
  const isLast = stepIndex >= visibleSteps.length - 1;

  return (
    <div
      className="fixed inset-0 z-50"
      role="dialog"
      aria-modal="true"
      aria-label="Quick guide"
    >
      {/* Dimmed backdrop via spotlight box-shadow when target exists */}
      {rect ? (
        <div
          aria-hidden="true"
          onClick={finish}
          style={{
            top: rect.top,
            left: rect.left,
            width: rect.width,
            height: rect.height,
            boxShadow: "0 0 0 9999px rgba(8, 10, 15, 0.68)",
          }}
          className="fixed rounded-full ring-2 ring-brand transition-all duration-300 ease-out"
        />
      ) : (
        <div
          aria-hidden="true"
          onClick={finish}
          className="fixed inset-0 bg-black/65 backdrop-blur-[1px]"
        />
      )}

      {/* Guided tooltip card with arrow pointing to the active button */}
      <div
        style={{
          top: cardTop,
          left: cardLeft,
          width: cardWidth,
        }}
        className="animate-pop-in fixed rounded-2xl border border-line bg-surface p-4 shadow-[var(--shadow-lift)]"
      >
        {rect && (
          <div
            aria-hidden="true"
            style={{ left: arrowLeft }}
            className="absolute -top-2 h-3.5 w-3.5 rotate-45 border-l border-t border-line bg-surface"
          />
        )}

        <div className="flex items-start justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-honey-soft px-2.5 py-0.5 text-[11px] font-medium text-honey-text">
            <Compass className="h-3 w-3" />
            <span>
              Step {stepIndex + 1} of {visibleSteps.length}
            </span>
          </div>
          <button
            type="button"
            onClick={finish}
            aria-label="Close guide"
            className="rounded-lg p-1 text-faint hover:text-foreground cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <h3 className="mt-2.5 text-[15px] font-semibold text-foreground">
          {currentStep.title}
        </h3>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
          {currentStep.description}
        </p>

        <div className="mt-4 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={finish}
            className="text-xs font-medium text-faint hover:text-foreground cursor-pointer"
          >
            Skip
          </button>

          <div className="flex items-center gap-1.5">
            {stepIndex > 0 && (
              <button
                type="button"
                onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
                className="inline-flex items-center gap-1 rounded-full border border-line bg-surface-2 px-3 py-1.5 text-xs font-medium text-foreground hover:bg-background cursor-pointer"
              >
                <ArrowLeft className="h-3 w-3" />
                Back
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                if (isLast) {
                  finish();
                } else {
                  setStepIndex((i) => Math.min(visibleSteps.length - 1, i + 1));
                }
              }}
              className="btn-hive px-3.5 py-1.5 text-xs cursor-pointer"
            >
              <span>{isLast ? "Got it" : "Next"}</span>
              {!isLast && <ArrowRight className="h-3 w-3" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
