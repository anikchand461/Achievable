"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

interface Node {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
}

export function ConstellationBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const warpBoostRef = useRef(0);
  const pathname = usePathname();

  useEffect(() => {
    warpBoostRef.current = 1;
  }, [pathname]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const count = width < 768 ? 22 : 42;
    const nodes: Node[] = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.32,
      vy: (Math.random() - 0.5) * 0.32,
      r: Math.random() * 1.6 + 0.8,
      alpha: Math.random() * 0.45 + 0.25,
    }));

    let pointerX = width / 2;
    let pointerY = height / 3;
    let rafId = 0;

    const onResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    const onMove = (e: MouseEvent) => {
      pointerX = e.clientX;
      pointerY = e.clientY;
    };

    window.addEventListener("resize", onResize);
    window.addEventListener("mousemove", onMove, { passive: true });

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      const isDark = document.documentElement.classList.contains("dark");
      const dotColor = isDark ? "129, 140, 248" : "79, 70, 229";
      const lineAlphaScale = isDark ? 0.24 : 0.14;

      const boost = 1 + warpBoostRef.current * 4.5;
      if (warpBoostRef.current > 0.01) {
        warpBoostRef.current *= 0.93;
      } else {
        warpBoostRef.current = 0;
      }

      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        if (!prefersReduced) {
          n.x += n.vx * boost;
          n.y += n.vy * boost;
        }
        if (n.x < -10) n.x = width + 10;
        if (n.x > width + 10) n.x = -10;
        if (n.y < -10) n.y = height + 10;
        if (n.y > height + 10) n.y = -10;

        // Subtle attraction line near cursor
        const pdx = n.x - pointerX;
        const pdy = n.y - pointerY;
        const pDist = Math.hypot(pdx, pdy);
        if (pDist < 170) {
          ctx.beginPath();
          ctx.moveTo(n.x, n.y);
          ctx.lineTo(pointerX, pointerY);
          ctx.strokeStyle = `rgba(${dotColor}, ${(1 - pDist / 170) * lineAlphaScale * 1.4})`;
          ctx.lineWidth = 0.8;
          ctx.stroke();
        }

        for (let j = i + 1; j < nodes.length; j++) {
          const m = nodes[j];
          const dx = n.x - m.x;
          const dy = n.y - m.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 135) {
            ctx.beginPath();
            ctx.moveTo(n.x, n.y);
            ctx.lineTo(m.x, m.y);
            ctx.strokeStyle = `rgba(${dotColor}, ${(1 - dist / 135) * lineAlphaScale})`;
            ctx.lineWidth = 0.7;
            ctx.stroke();
          }
        }

        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${dotColor}, ${Math.min(0.95, n.alpha * (isDark ? 1.15 : 0.65))})`;
        ctx.fill();
      }

      if (!prefersReduced) {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    draw();

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("mousemove", onMove);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0"
    />
  );
}
