"use client";

export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <>
      <div
        aria-hidden="true"
        className="animate-route-bar pointer-events-none fixed inset-x-0 top-0 z-50 h-1 bg-gradient-to-r from-indigo-500 via-violet-400 to-cyan-400 shadow-[0_0_12px_rgba(99,102,241,0.7)]"
      />
      <div className="animate-route-enter">{children}</div>
    </>
  );
}
