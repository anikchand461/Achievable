"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Smoothly interpolated cursor aura that gives dark & light surfaces
 * a cinematic radial light response as the user moves their pointer.
 */
export function CursorSpotlight() {
  const glowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (window.matchMedia("(pointer: coarse)").matches) return;

    let targetX = window.innerWidth / 2;
    let targetY = window.innerHeight / 3;
    let currentX = targetX;
    let currentY = targetY;
    let rafId = 0;

    const onMove = (e: MouseEvent) => {
      targetX = e.clientX;
      targetY = e.clientY;
    };

    const tick = () => {
      currentX += (targetX - currentX) * 0.09;
      currentY += (targetY - currentY) * 0.09;
      if (glowRef.current) {
        glowRef.current.style.transform = `translate3d(${currentX - 260}px, ${currentY - 260}px, 0)`;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    window.addEventListener("mousemove", onMove, { passive: true });
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("mousemove", onMove);
    };
  }, []);

  return (
    <div
      ref={glowRef}
      aria-hidden="true"
      className="pointer-events-none fixed left-0 top-0 z-0 hidden md:block h-[520px] w-[520px] rounded-full bg-indigo-500/12 dark:bg-indigo-500/16 blur-[110px] will-change-transform"
    />
  );
}

/**
 * Scroll-scrubbed orbital hero backdrop that rotates and shifts smoothly
 * with both scroll position and cursor movement.
 */
export function CinematicHeroStage({ children }: { children: React.ReactNode }) {
  const outerRingRef = useRef<SVGSVGElement>(null);
  const innerRingRef = useRef<SVGSVGElement>(null);
  const heroTextRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let targetScroll = window.scrollY;
    let smoothScroll = targetScroll;
    let targetMouseX = 0;
    let targetMouseY = 0;
    let smoothMouseX = 0;
    let smoothMouseY = 0;
    let rafId = 0;

    const onScroll = () => {
      targetScroll = window.scrollY;
    };

    const onMove = (e: MouseEvent) => {
      targetMouseX = (e.clientX / window.innerWidth - 0.5) * 24;
      targetMouseY = (e.clientY / window.innerHeight - 0.5) * 18;
    };

    const tick = () => {
      smoothScroll += (targetScroll - smoothScroll) * 0.1;
      smoothMouseX += (targetMouseX - smoothMouseX) * 0.08;
      smoothMouseY += (targetMouseY - smoothMouseY) * 0.08;

      if (outerRingRef.current) {
        outerRingRef.current.style.transform = `translate3d(${smoothMouseX}px, ${smoothMouseY}px, 0) rotate(${smoothScroll * 0.12}deg)`;
      }
      if (innerRingRef.current) {
        innerRingRef.current.style.transform = `translate3d(${-smoothMouseX * 0.7}px, ${-smoothMouseY * 0.7}px, 0) rotate(${-smoothScroll * 0.18}deg)`;
      }
      if (heroTextRef.current) {
        const progress = Math.min(1, Math.max(0, smoothScroll / 460));
        const scale = 1 - progress * 0.05;
        const opacity = 1 - progress * 0.55;
        const lift = -progress * 26;
        heroTextRef.current.style.transform = `translate3d(0, ${lift}px, 0) scale(${scale})`;
        heroTextRef.current.style.opacity = String(opacity);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("mousemove", onMove, { passive: true });
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("mousemove", onMove);
    };
  }, []);

  return (
    <div className="relative">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-[520px] w-[820px] overflow-visible"
      >
        <div className="animate-pulse-aura absolute left-1/2 top-12 h-80 w-80 -translate-x-1/2 rounded-full bg-indigo-500/20 blur-3xl" />

        <svg
          ref={outerRingRef}
          viewBox="0 0 500 500"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="mx-auto h-[460px] w-[460px] opacity-60 will-change-transform"
        >
          <defs>
            <linearGradient id="cine-arc" x1="60" y1="60" x2="440" y2="440" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#818CF8" stopOpacity="0.95" />
              <stop offset="50%" stopColor="#6366F1" stopOpacity="0.12" />
              <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.75" />
            </linearGradient>
          </defs>
          <circle
            cx="250"
            cy="250"
            r="210"
            stroke="url(#cine-arc)"
            strokeWidth="1.25"
            strokeDasharray="10 12"
          />
          <path
            d="M 250 40 A 210 210 0 0 1 428 138"
            stroke="#818CF8"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <circle cx="250" cy="40" r="5" fill="#A5B4FC" />
          <circle cx="428" cy="138" r="4" fill="#6366F1" />
        </svg>

        <svg
          ref={innerRingRef}
          viewBox="0 0 500 500"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="absolute left-1/2 top-0 -translate-x-1/2 h-[460px] w-[460px] opacity-45 will-change-transform"
        >
          <circle
            cx="250"
            cy="250"
            r="155"
            stroke="rgba(161, 161, 170, 0.25)"
            strokeWidth="1"
            strokeDasharray="4 10"
          />
          <path
            d="M 110 318 A 155 155 0 0 0 295 398"
            stroke="#6366F1"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle cx="110" cy="318" r="4" fill="#818CF8" />
        </svg>
      </div>

      <div ref={heroTextRef} className="relative will-change-transform">
        {children}
      </div>
    </div>
  );
}

/**
 * Scroll-scrubbed 3D depth wrapper: as a section approaches the viewport center,
 * it smoothly rotates flat from a subtle 3D tilt and scales into crisp focus.
 */
export function ScrollDepthFrame({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const frameRef = useRef<HTMLDivElement>(null);
  const [style, setStyle] = useState<{ transform: string; opacity: number }>({
    transform: "perspective(1200px) rotateX(0deg) scale(1)",
    opacity: 1,
  });

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let rafId = 0;

    const update = () => {
      const el = frameRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight;
      // 0 when well below viewport, 1 once top enters upper-middle of screen
      const raw = (vh - rect.top) / (vh * 0.68);
      const progress = Math.min(1, Math.max(0, raw));
      const eased = 1 - Math.pow(1 - progress, 3);
      const tiltX = (1 - eased) * 7;
      const scale = 0.96 + eased * 0.04;
      const translateY = (1 - eased) * 28;
      const opacity = 0.45 + eased * 0.55;

      setStyle({
        transform: `perspective(1200px) translate3d(0, ${translateY.toFixed(1)}px, 0) rotateX(${tiltX.toFixed(2)}deg) scale(${scale.toFixed(4)})`,
        opacity,
      });
    };

    const onScroll = () => {
      window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <div ref={frameRef} style={style} className={`will-change-transform ${className}`}>
      {children}
    </div>
  );
}
