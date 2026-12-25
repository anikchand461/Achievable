"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

export function ScrollProgressHud() {
  const pathname = usePathname();
  const [pct, setPct] = useState(0);

  useEffect(() => {
    const update = () => {
      const max =
        document.documentElement.scrollHeight - window.innerHeight;
      if (max <= 0) {
        setPct(0);
        return;
      }
      setPct(Math.min(100, Math.max(0, Math.round((window.scrollY / max) * 100))));
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [pathname]);

  const label =
    pathname === "/"
      ? "HOME"
      : pathname.replace(/^\//, "").split("/")[0].toUpperCase();

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed bottom-4 right-4 z-30 hidden md:flex items-center gap-3 rounded-full border border-line bg-surface/85 px-3.5 py-1.5 backdrop-blur-md shadow-[var(--shadow-card)]"
    >
      <span className="font-mono text-[10px] tracking-wider text-faint">
        {label}
      </span>
      <div className="h-1 w-16 overflow-hidden rounded-full bg-surface-2">
        <div
          style={{ width: `${pct}%` }}
          className="h-full rounded-full bg-indigo-500 transition-[width] duration-150 ease-out"
        />
      </div>
      <span className="font-mono text-[10px] text-foreground w-7 text-right">
        {String(pct).padStart(2, "0")}%
      </span>
    </div>
  );
}
