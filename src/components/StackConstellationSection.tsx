"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ScrollReveal } from "./ScrollReveal";

const STACK_CLUSTERS = [
  {
    id: "01",
    name: "FRONTEND",
    stack: "React · Next.js · TypeScript · Tailwind · Accessibility",
    href: "/s/frontend",
    hub: { x: 110, y: 78, label: "Frontend" },
    nodes: [
      { x: 56, y: 48 },
      { x: 162, y: 44 },
      { x: 74, y: 122 },
      { x: 150, y: 118 },
    ],
  },
  {
    id: "02",
    name: "BACKEND",
    stack: "FastAPI · Node.js · PostgreSQL · Auth · System Design",
    href: "/s/backend",
    hub: { x: 250, y: 92, label: "Backend" },
    nodes: [
      { x: 210, y: 46 },
      { x: 300, y: 54 },
      { x: 222, y: 144 },
      { x: 306, y: 136 },
    ],
  },
  {
    id: "03",
    name: "AI & DATA",
    stack: "PyTorch · RAG · Evals · SQL · Linear Algebra",
    href: "/s/ai-engineering",
    hub: { x: 145, y: 192, label: "AI & Data" },
    nodes: [
      { x: 78, y: 178 },
      { x: 96, y: 238 },
      { x: 198, y: 234 },
      { x: 216, y: 184 },
    ],
  },
  {
    id: "04",
    name: "CLOUD & OPS",
    stack: "Linux · Docker · Kubernetes · CI/CD · Security",
    href: "/s/cloud-devops",
    hub: { x: 274, y: 204, label: "Cloud & Ops" },
    nodes: [
      { x: 242, y: 168 },
      { x: 326, y: 182 },
      { x: 254, y: 248 },
      { x: 320, y: 244 },
    ],
  },
] as const;

export function StackConstellationSection() {
  const [activeIdx, setActiveIdx] = useState(0);

  return (
    <ScrollReveal>
      <section className="relative overflow-hidden rounded-3xl border border-line bg-surface p-5 sm:p-8 lg:p-11 shadow-[var(--shadow-card)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-20 -bottom-24 h-72 w-72 rounded-full bg-indigo-500/15 blur-3xl"
        />

        <div className="relative grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10 lg:items-center">
          {/* Left: Stack Roster (inspired by 00:02-00:04 in ari.mp4) */}
          <div className="min-w-0 lg:col-span-6 space-y-6">
            <div className="space-y-2">
              <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-indigo-600 dark:text-indigo-400">
                04 · Arsenal
              </div>
              <h2 className="text-2xl font-bold tracking-[-0.025em] text-foreground sm:text-3xl lg:text-4xl">
                Every stack, one library.
              </h2>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Hover or tap any track to inspect its connected topic cluster and
                jump straight into curated picks.
              </p>
            </div>

            <div className="divide-y divide-line border-y border-line">
              {STACK_CLUSTERS.map((cluster, idx) => {
                const active = idx === activeIdx;
                return (
                  <Link
                    key={cluster.id}
                    href={cluster.href}
                    onMouseEnter={() => setActiveIdx(idx)}
                    onFocus={() => setActiveIdx(idx)}
                    className={`group flex items-center justify-between gap-4 py-3.5 px-2 transition-colors ${
                      active ? "bg-indigo-500/8" : "hover:bg-surface-2/60"
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-5 min-w-0">
                      <span
                        className={`font-mono text-[11px] tracking-wider shrink-0 ${
                          active
                            ? "text-indigo-600 dark:text-indigo-300 font-semibold"
                            : "text-faint"
                        }`}
                      >
                        {cluster.id} &nbsp; {cluster.name}
                      </span>
                      <span
                        className={`text-xs leading-relaxed sm:truncate transition-colors ${
                          active
                            ? "text-foreground font-medium"
                            : "text-muted-foreground"
                        }`}
                      >
                        {cluster.stack}
                      </span>
                    </div>
                    <ArrowRight
                      className={`h-3.5 w-3.5 shrink-0 transition-transform ${
                        active
                          ? "text-indigo-600 dark:text-indigo-300 translate-x-0.5"
                          : "text-faint group-hover:translate-x-0.5"
                      }`}
                    />
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Right: Interactive Node Constellation Map */}
          <div className="min-w-0 lg:col-span-6">
            <div className="rounded-2xl border border-line bg-background/80 p-4 sm:p-5">
              <svg
                viewBox="0 0 370 280"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="w-full h-auto"
                aria-label="Interactive technology stack constellation"
              >
                {/* Cross-cluster backbone */}
                <path
                  d="M110 78 L250 92 L274 204 L145 192 Z"
                  stroke="rgba(99, 102, 241, 0.2)"
                  strokeWidth="1"
                  strokeDasharray="4 4"
                />

                {STACK_CLUSTERS.map((cluster, idx) => {
                  const active = idx === activeIdx;
                  return (
                    <g
                      key={cluster.id}
                      onMouseEnter={() => setActiveIdx(idx)}
                      className="cursor-pointer"
                    >
                      {cluster.nodes.map((pt, nIdx) => (
                        <g key={nIdx}>
                          <line
                            x1={cluster.hub.x}
                            y1={cluster.hub.y}
                            x2={pt.x}
                            y2={pt.y}
                            stroke={
                              active
                                ? "rgba(99, 102, 241, 0.75)"
                                : "rgba(161, 161, 170, 0.2)"
                            }
                            strokeWidth={active ? 1.5 : 1}
                          />
                          <circle
                            cx={pt.x}
                            cy={pt.y}
                            r={active ? 4.5 : 2.8}
                            fill={active ? "#818CF8" : "rgba(161, 161, 170, 0.4)"}
                          />
                        </g>
                      ))}

                      {active && (
                        <circle
                          cx={cluster.hub.x}
                          cy={cluster.hub.y}
                          r="22"
                          fill="rgba(99, 102, 241, 0.16)"
                          className="animate-pulse"
                        />
                      )}

                      <circle
                        cx={cluster.hub.x}
                        cy={cluster.hub.y}
                        r={active ? 8 : 5}
                        fill={active ? "#6366F1" : "rgba(161, 161, 170, 0.45)"}
                        stroke={active ? "#FAFAFA" : "none"}
                        strokeWidth="1.5"
                      />

                      <text
                        x={cluster.hub.x}
                        y={cluster.hub.y - 14}
                        textAnchor="middle"
                        className={`font-mono text-[10px] ${
                          active
                            ? "fill-foreground font-semibold"
                            : "fill-muted-foreground"
                        }`}
                      >
                        {cluster.hub.label}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>
        </div>
      </section>
    </ScrollReveal>
  );
}
