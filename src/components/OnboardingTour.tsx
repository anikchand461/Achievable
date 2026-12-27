"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Compass, Menu, X } from "lucide-react";

interface TourStep {
  id: string;
  target: string;
  mobileTarget: string;
  title: string;
  description: string;
}

const BASE_TOUR_STEPS: TourStep[] = [
  {
    id: "explore",
    target: "nav-explore",
    mobileTarget: "nav-menu",
    title: "Explore curated library",
    description:
      "Browse 48+ hand-picked courses, sheets, tools, and books filtered across 17 topic shelves, types, and pricing.",
  },
  {
    id: "paths",
    target: "nav-paths",
    mobileTarget: "nav-menu",
    title: "Follow learning paths",
    description:
      "Use structured step-by-step roadmaps for CS Foundations, Full-Stack, AI Engineering, and Interviews.",
  },
  {
    id: "campus",
    target: "nav-campus",
    mobileTarget: "nav-menu",
    title: "Campus Hub & PYQ tools",
    description:
      "Verify your university roll number once to unlock semester PYQ sync, the 100-point MAR tracker, and the SGPA calculator.",
  },
  {
    id: "hackathons",
    target: "nav-hackathons",
    mobileTarget: "nav-menu",
    title: "Hackathons & deadlines",
    description:
      "Track upcoming India and global hackathons with live closing countdowns so you never miss a deadline.",
  },
  {
    id: "library",
    target: "nav-library",
    mobileTarget: "nav-menu",
    title: "Engineering Library & Virtual Labs",
    description:
      "Read free DOAB & Open Library textbooks, Virtual Labs manuals, and interactive circuit, math, and code simulators.",
  },
  {
    id: "sgpa",
    target: "nav-sgpa",
    mobileTarget: "nav-menu",
    title: "SGPA & CGPA tracker",
    description:
      "Calculate semester SGPA and overall CGPA with presets for UGC, MAKAUT, VTU, Anna, AKTU, and Mumbai University.",
  },
  {
    id: "cheatsheets",
    target: "nav-cheatsheets",
    mobileTarget: "nav-menu",
    title: "Cheat sheets & quick prep",
    description:
      "Browse 15+ open-source quick references for DSA, system design, Git, SQL, Docker, and placement interviews.",
  },
  {
    id: "research-fun",
    target: "nav-more",
    mobileTarget: "nav-menu",
    title: "Research desk & Fun zone",
    description:
      "Explore faculty & DRDO research roadmaps or take a break with typing, chess, music, and mini-games.",
  },
  {
    id: "more",
    target: "nav-more",
    mobileTarget: "nav-menu",
    title: "Tech feed, This week & App",
    description:
      "Read live developer news (HN, Dev.to, Lobsters), weekly picks, and grab the Android APK inside More (or Menu on mobile).",
  },
  {
    id: "search",
    target: "nav-search",
    mobileTarget: "nav-menu",
    title: "Instant search (⌘K)",
    description:
      "Press ⌘K (Ctrl+K) or tap Search in the menu to jump straight to any resource, shelf, or hackathon.",
  },
  {
    id: "saved",
    target: "nav-saved",
    mobileTarget: "nav-menu",
    title: "Your saved picks",
    description:
      "Bookmark any card while browsing and revisit your saved collection anytime here.",
  },
  {
    id: "submit",
    target: "nav-submit",
    mobileTarget: "nav-menu",
    title: "Share a resource",
    description:
      "Found a high-signal course, sheet, or tool? Submit it here for owner review and publishing.",
  },
  {
    id: "account",
    target: "nav-account",
    mobileTarget: "nav-menu",
    title: "Account, theme & tour",
    description:
      "Switch Light/Dark mode, replay this Quick tour anytime, or sign out from your account menu.",
  },
];

const ADMIN_TOUR_STEP: TourStep = {
  id: "admin",
  target: "nav-account",
  mobileTarget: "nav-menu",
  title: "Owner admin controls",
  description:
    "Open Admin Console, Student Deals, and Programs anytime from your Owner menu.",
};

interface SpotlightState {
  top: number;
  left: number;
  width: number;
  height: number;
  viaMobileMenu: boolean;
}

function isElementVisible(el: Element | null): el is HTMLElement {
  if (!el) return false;
  const box = el.getBoundingClientRect();
  return box.width > 0 && box.height > 0;
}

/**
 * Interactive guided tour covering every core section on desktop, tablet, and mobile.
 */
export function OnboardingTour({
  userEmail,
  isOwner = false,
  open,
  onClose,
}: {
  userEmail?: string | null;
  isOwner?: boolean;
  open: boolean;
  onClose: () => void;
}) {
  const [stepIndex, setStepIndex] = useState(0);
  const [spotlight, setSpotlight] = useState<SpotlightState | null>(null);
  const [viewport, setViewport] = useState({ width: 1200, height: 800 });

  const steps = useMemo(
    () => (isOwner ? [...BASE_TOUR_STEPS, ADMIN_TOUR_STEP] : BASE_TOUR_STEPS),
    [isOwner]
  );

  const safeStepIndex = Math.min(stepIndex, steps.length - 1);
  const currentStep = steps[safeStepIndex];

  const measure = useCallback(() => {
    if (!open || !currentStep) return;
    setViewport({ width: window.innerWidth, height: window.innerHeight });

    const primaryEl = document.querySelector(`[data-tour="${currentStep.target}"]`);
    if (isElementVisible(primaryEl)) {
      const box = primaryEl.getBoundingClientRect();
      setSpotlight({
        top: box.top - 4,
        left: box.left - 4,
        width: box.width + 8,
        height: box.height + 8,
        viaMobileMenu: false,
      });
      return;
    }

    const fallbackEl = document.querySelector(
      `[data-tour="${currentStep.mobileTarget}"]`
    );
    if (isElementVisible(fallbackEl)) {
      const box = fallbackEl.getBoundingClientRect();
      setSpotlight({
        top: box.top - 4,
        left: box.left - 4,
        width: box.width + 8,
        height: box.height + 8,
        viaMobileMenu: currentStep.mobileTarget === "nav-menu",
      });
      return;
    }

    setSpotlight(null);
  }, [open, currentStep]);

  const finish = useCallback(() => {
    if (userEmail && typeof window !== "undefined") {
      try {
        localStorage.setItem(
          `campushive-tour-done:${userEmail.toLowerCase()}`,
          "1"
        );
      } catch {
        // ignore storage errors
      }
    }
    setStepIndex(0);
    onClose();
  }, [userEmail, onClose]);

  useEffect(() => {
    if (!open) return;
    const id = window.requestAnimationFrame(measure);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        finish();
      } else if (e.key === "ArrowRight") {
        if (safeStepIndex >= steps.length - 1) {
          finish();
        } else {
          setStepIndex((i) => Math.min(steps.length - 1, i + 1));
        }
      } else if (e.key === "ArrowLeft") {
        setStepIndex((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.cancelAnimationFrame(id);
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
      window.removeEventListener("keydown", onKey);
    };
  }, [open, measure, finish, safeStepIndex, steps.length]);

  if (!open || !currentStep) return null;

  const cardWidth = Math.min(340, viewport.width - 24);
  const anchorX = spotlight
    ? spotlight.left + spotlight.width / 2
    : viewport.width / 2;
  const cardLeft = Math.max(
    12,
    Math.min(anchorX - cardWidth / 2, viewport.width - cardWidth - 12)
  );
  const rawTop = spotlight ? spotlight.top + spotlight.height + 14 : 96;
  const cardTop = Math.max(12, Math.min(rawTop, viewport.height - 250));
  const arrowLeft = Math.max(
    18,
    Math.min(anchorX - cardLeft - 7, cardWidth - 30)
  );
  const isLast = safeStepIndex >= steps.length - 1;

  return (
    <div
      className="fixed inset-0 z-50"
      role="dialog"
      aria-modal="true"
      aria-label="Quick tour"
    >
      {spotlight ? (
        <div
          aria-hidden="true"
          onClick={finish}
          style={{
            top: spotlight.top,
            left: spotlight.left,
            width: spotlight.width,
            height: spotlight.height,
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

      <div
        style={{
          top: cardTop,
          left: cardLeft,
          width: cardWidth,
        }}
        className="animate-pop-in fixed rounded-2xl border border-line bg-surface shadow-[var(--shadow-lift)]"
      >
        {spotlight && (
          <div
            aria-hidden="true"
            style={{ left: arrowLeft }}
            className="absolute -top-2 h-3.5 w-3.5 rotate-45 border-l border-t border-line bg-surface"
          />
        )}
        <div className="max-h-[calc(100dvh-32px)] overflow-y-auto p-4">

        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-honey-soft px-2.5 py-0.5 text-[11px] font-medium text-honey-text">
              <Compass className="h-3 w-3" />
              <span>
                Step {safeStepIndex + 1} of {steps.length}
              </span>
            </div>
            {spotlight?.viaMobileMenu && (
              <span className="inline-flex items-center gap-1 rounded-full bg-surface-2 px-2 py-0.5 text-[10.5px] font-medium text-muted-foreground">
                <Menu className="h-2.5 w-2.5" />
                In Menu
              </span>
            )}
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

        <div className="mt-3 flex items-center gap-1" aria-hidden="true">
          {steps.map((step, idx) => (
            <span
              key={step.id}
              className={`h-1 flex-1 rounded-full transition-colors ${
                idx <= safeStepIndex ? "bg-brand" : "bg-surface-2"
              }`}
            />
          ))}
        </div>

        <div className="mt-3.5 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={finish}
            className="text-xs font-medium text-faint hover:text-foreground cursor-pointer"
          >
            Skip
          </button>

          <div className="flex items-center gap-1.5">
            {safeStepIndex > 0 && (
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
                  setStepIndex((i) => Math.min(steps.length - 1, i + 1));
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
    </div>
  );
}
