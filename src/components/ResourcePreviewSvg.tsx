"use client";

import { useState } from "react";
import { Globe } from "lucide-react";
import resourceThumbnails from "@/data/resource-thumbnails.json";

const THUMBNAIL_MAP = resourceThumbnails as Record<string, string | null>;

interface PreviewProps {
  shelf: string;
  type?: string;
  slug?: string;
  domain?: string;
  title?: string;
  url?: string;
  thumbnailUrl?: string | null;
  className?: string;
}

interface Palette {
  primary: string;
  light: string;
  secondary: string;
  glow: string;
}

const PALETTES: Palette[] = [
  {
    primary: "#6366F1",
    light: "#A5B4FC",
    secondary: "#10B981",
    glow: "rgba(99,102,241,0.18)",
  },
  {
    primary: "#0EA5E9",
    light: "#7DD3FC",
    secondary: "#6366F1",
    glow: "rgba(14,165,233,0.18)",
  },
  {
    primary: "#8B5CF6",
    light: "#C4B5FD",
    secondary: "#38BDF8",
    glow: "rgba(139,92,246,0.18)",
  },
  {
    primary: "#10B981",
    light: "#6EE7B7",
    secondary: "#6366F1",
    glow: "rgba(16,185,129,0.16)",
  },
];

function hashSeed(input: string): number {
  let hash = 5381;
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 33) ^ input.charCodeAt(i);
  }
  return Math.abs(hash);
}

function isIconStyleThumb(url: string): boolean {
  const lower = url.toLowerCase();
  return (
    lower.includes("google.com/s2/favicons") ||
    lower.includes("icons.duckduckgo.com") ||
    lower.includes("apple-touch-icon") ||
    lower.includes("favicon") ||
    /\.ico(\?|$)/i.test(lower)
  );
}

/**
 * Custom per-resource browser mockup + geometric SVG preview.
 */
export function ResourcePreviewSvg({
  shelf,
  type = "Course",
  slug,
  domain,
  title,
  thumbnailUrl,
  className = "h-32 w-full",
}: PreviewProps) {
  const seedStr = `${slug ?? shelf}-${type}-${domain ?? ""}`;
  const seed = hashSeed(seedStr);
  const palette = PALETTES[seed % PALETTES.length];
  const patternId = `grid-${seed.toString(36)}`;
  const variant = seed % 2;
  const cleanDomain = (domain ?? "").replace(/^www\./, "");
  const [failedDomain, setFailedDomain] = useState<string | null>(null);
  const iconOk = Boolean(cleanDomain) && failedDomain !== cleanDomain;
  const realThumb = thumbnailUrl || (slug ? THUMBNAIL_MAP[slug] ?? null : null);
  const [failedThumb, setFailedThumb] = useState<string | null>(null);
  const thumbOk = Boolean(realThumb) && failedThumb !== realThumb;
  const isIconThumb = Boolean(realThumb && isIconStyleThumb(realThumb));

  return (
    <div
      className={`relative flex flex-col overflow-hidden rounded-xl border border-line bg-background/85 ${className}`}
    >
      {/* Mini Browser Top Chrome */}
      <div className="flex items-center justify-between gap-2 border-b border-line bg-surface-2/70 px-3 py-1.5">
        <div className="flex items-center gap-1 shrink-0">
          <span className="h-1.5 w-1.5 rounded-full bg-rose-400/80" />
          <span className="h-1.5 w-1.5 rounded-full bg-amber-400/80" />
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400/80" />
        </div>
        <div className="flex items-center gap-1.5 truncate rounded-full bg-background/80 px-2 py-0.5 text-[9.5px] font-mono text-muted-foreground">
          {cleanDomain && iconOk ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={`https://www.google.com/s2/favicons?domain=${encodeURIComponent(cleanDomain)}&sz=32`}
              alt=""
              width={12}
              height={12}
              onError={() => setFailedDomain(cleanDomain)}
              className="h-3 w-3 rounded-sm shrink-0"
            />
          ) : (
            <Globe className="h-2.5 w-2.5 text-indigo-500 dark:text-indigo-400 shrink-0" />
          )}
          <span className="truncate">{cleanDomain || "campushive"}</span>
        </div>
        <span className="font-mono text-[9px] uppercase tracking-wider text-faint shrink-0">
          {type}
        </span>
      </div>

      {/* Visual Preview Canvas: Real Thumbnail with SVG fallback */}
      <div className="relative flex-1 overflow-hidden bg-surface-2/60">
        {realThumb && thumbOk ? (
          isIconThumb ? (
            <div
              className="flex h-full w-full items-center justify-center p-4"
              style={{
                background: `radial-gradient(circle at 50% 45%, ${palette.glow}, transparent 75%)`,
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={realThumb}
                alt={title ? `Logo for ${title}` : "Resource logo"}
                loading="lazy"
                referrerPolicy="no-referrer"
                onError={() => setFailedThumb(realThumb)}
                className="h-14 w-14 rounded-xl object-contain shadow-sm transition-transform duration-300 ease-out group-hover:scale-105"
              />
            </div>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={realThumb}
              alt={title ? `Thumbnail for ${title}` : "Resource thumbnail"}
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => setFailedThumb(realThumb)}
              className="h-full w-full object-cover object-center transition-transform duration-300 ease-out group-hover:scale-[1.04]"
            />
          )
        ) : (
          <>
            <div
              aria-hidden="true"
              style={{
                background: `radial-gradient(circle at ${
                  variant === 0 ? "82% 22%" : "20% 24%"
                }, ${palette.glow}, transparent 62%)`,
              }}
              className="pointer-events-none absolute inset-0"
            />

            <svg
              viewBox="0 0 320 110"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="h-full w-full transition-transform duration-300 ease-out group-hover:scale-[1.03]"
              aria-label={title ? `Preview illustration for ${title}` : undefined}
            >
              <defs>
                <pattern id={patternId} width="16" height="16" patternUnits="userSpaceOnUse">
                  <circle
                    cx="1"
                    cy="1"
                    r="0.8"
                    fill="currentColor"
                    className="text-foreground/10"
                  />
                </pattern>
              </defs>
              <rect width="320" height="110" fill={`url(#${patternId})`} />
              {renderDiagram(shelf, type, variant, palette)}
            </svg>
          </>
        )}
      </div>
    </div>
  );
}

function renderDiagram(shelf: string, type: string, variant: number, p: Palette) {
  if (type === "Book") {
    return (
      <g>
        <path
          d="M72 24 L160 14 L248 24 V90 L160 100 L72 90 Z"
          fill={p.primary}
          fillOpacity="0.12"
          stroke={p.light}
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <line x1="160" y1="14" x2="160" y2="100" stroke={p.light} strokeWidth="1.3" strokeOpacity="0.7" />
        <line x1="90" y1="38" x2="144" y2="34" stroke={p.light} strokeOpacity="0.65" strokeWidth="2.2" strokeLinecap="round" />
        <line x1="90" y1="50" x2="138" y2="47" stroke={p.light} strokeOpacity="0.35" strokeWidth="2" strokeLinecap="round" />
        <line x1="90" y1="62" x2="142" y2="59" stroke={p.light} strokeOpacity="0.35" strokeWidth="2" strokeLinecap="round" />
        <rect x="176" y="34" width="54" height="30" rx="6" fill={p.secondary} fillOpacity="0.18" stroke={p.secondary} strokeWidth="1.2" />
        <line x1="176" y1="76" x2="230" y2="79" stroke={p.light} strokeOpacity="0.45" strokeWidth="2" strokeLinecap="round" />
      </g>
    );
  }

  if (type === "Sheet") {
    return (
      <g>
        {[0, 1, 2].map((col) => {
          const x = 40 + col * 84;
          const accent = col === variant ? p.secondary : p.primary;
          const stroke = col === variant ? p.secondary : p.light;
          return (
            <g key={col}>
              <rect
                x={x}
                y="18"
                width="72"
                height="74"
                rx="9"
                fill={accent}
                fillOpacity="0.1"
                stroke={stroke}
                strokeWidth="1.25"
                strokeOpacity="0.75"
              />
              <rect x={x + 10} y="29" width="34" height="6" rx="3" fill={stroke} fillOpacity="0.65" />
              <line x1={x + 10} y1="47" x2={x + 58} y2="47" stroke={stroke} strokeOpacity="0.35" strokeWidth="2" strokeLinecap="round" />
              <line x1={x + 10} y1="59" x2={x + 50} y2="59" stroke={stroke} strokeOpacity="0.35" strokeWidth="2" strokeLinecap="round" />
              <line x1={x + 10} y1="71" x2={x + 60} y2="71" stroke={stroke} strokeOpacity="0.35" strokeWidth="2" strokeLinecap="round" />
            </g>
          );
        })}
      </g>
    );
  }

  if (type === "Article") {
    return variant === 0 ? (
      <g>
        <rect x="46" y="16" width="132" height="78" rx="10" fill={p.primary} fillOpacity="0.1" stroke={p.light} strokeWidth="1.3" />
        <rect x="60" y="28" width="80" height="7" rx="3.5" fill={p.light} fillOpacity="0.7" />
        <line x1="60" y1="46" x2="162" y2="46" stroke={p.light} strokeOpacity="0.35" strokeWidth="2" strokeLinecap="round" />
        <line x1="60" y1="57" x2="150" y2="57" stroke={p.light} strokeOpacity="0.35" strokeWidth="2" strokeLinecap="round" />
        <line x1="60" y1="68" x2="158" y2="68" stroke={p.light} strokeOpacity="0.35" strokeWidth="2" strokeLinecap="round" />
        <circle cx="232" cy="38" r="12" fill={p.primary} fillOpacity="0.22" stroke={p.light} strokeWidth="1.4" />
        <circle cx="268" cy="72" r="10" fill={p.secondary} fillOpacity="0.2" stroke={p.secondary} strokeWidth="1.3" />
        <path d="M178 48 L220 38 M232 48 L262 64" stroke={p.light} strokeOpacity="0.45" strokeWidth="1.3" strokeDasharray="3 3" />
      </g>
    ) : (
      <g>
        <path
          d="M34 82 C78 76, 102 30, 152 38 C194 44, 214 18, 286 24"
          stroke={p.light}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d="M34 88 C90 86, 128 60, 178 62 C222 64, 246 42, 286 46"
          stroke={p.secondary}
          strokeWidth="1.8"
          strokeDasharray="4 4"
          strokeLinecap="round"
        />
        <circle cx="152" cy="38" r="5.5" fill={p.primary} stroke="#FAFAFA" strokeWidth="1.5" />
        <circle cx="236" cy="24" r="5" fill={p.secondary} stroke="#FAFAFA" strokeWidth="1.4" />
      </g>
    );
  }

  if (type === "Tool") {
    return (
      <g>
        <rect x="48" y="16" width="224" height="78" rx="11" fill={p.primary} fillOpacity="0.09" stroke={p.light} strokeWidth="1.35" />
        <line x1="48" y1="34" x2="272" y2="34" stroke={p.light} strokeOpacity="0.28" />
        <circle cx="62" cy="25" r="2.5" fill="#F43F5E" fillOpacity="0.75" />
        <circle cx="71" cy="25" r="2.5" fill="#F59E0B" fillOpacity="0.75" />
        <circle cx="80" cy="25" r="2.5" fill="#10B981" fillOpacity="0.75" />
        <path d="M64 50 L72 56 L64 62" stroke={p.secondary} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        <line x1="80" y1="56" x2="164" y2="56" stroke={p.light} strokeOpacity="0.7" strokeWidth="2.2" strokeLinecap="round" />
        <line x1="64" y1="72" x2="210" y2="72" stroke={p.light} strokeOpacity="0.35" strokeWidth="2" strokeLinecap="round" />
      </g>
    );
  }

  switch (shelf) {
    case "dsa":
      return (
        <g>
          <line x1="160" y1="22" x2="104" y2="54" stroke={p.light} strokeWidth="1.5" strokeOpacity="0.6" />
          <line x1="160" y1="22" x2="216" y2="54" stroke={p.light} strokeWidth="1.5" strokeOpacity="0.6" />
          <line x1="104" y1="54" x2="74" y2="88" stroke={p.primary} strokeWidth="1.5" strokeOpacity="0.45" />
          <line x1="216" y1="54" x2="188" y2="88" stroke={p.secondary} strokeWidth="1.5" strokeOpacity="0.55" />
          <circle cx="160" cy="22" r="10" fill={p.primary} fillOpacity="0.22" stroke={p.light} strokeWidth="1.5" />
          <circle cx="104" cy="54" r="9" fill={p.primary} fillOpacity="0.16" stroke={p.light} strokeWidth="1.3" />
          <circle cx="216" cy="54" r="9" fill={p.secondary} fillOpacity="0.18" stroke={p.secondary} strokeWidth="1.3" />
          <circle cx="74" cy="88" r="7" fill="currentColor" className="text-surface" stroke={p.primary} strokeWidth="1.2" />
          <circle cx="188" cy="88" r="7" fill={p.secondary} fillOpacity="0.25" stroke={p.secondary} strokeWidth="1.3" />
        </g>
      );

    case "system-design":
    case "backend":
      return (
        <g>
          <rect x="34" y="40" width="52" height="30" rx="8" fill={p.primary} fillOpacity="0.16" stroke={p.light} strokeWidth="1.4" />
          <rect x="134" y="20" width="52" height="28" rx="8" fill={p.primary} fillOpacity="0.22" stroke={p.light} strokeWidth="1.4" />
          <rect x="134" y="64" width="52" height="28" rx="8" fill={p.secondary} fillOpacity="0.15" stroke={p.secondary} strokeWidth="1.4" />
          <rect x="234" y="40" width="52" height="30" rx="8" fill={p.primary} fillOpacity="0.14" stroke={p.light} strokeWidth="1.4" />
          <path d="M86 55 H110 V34 H134" stroke={p.light} strokeWidth="1.4" strokeDasharray="3 3" />
          <path d="M86 55 H110 V78 H134" stroke={p.secondary} strokeWidth="1.4" strokeDasharray="3 3" />
          <path d="M186 34 H210 V55 H234" stroke={p.light} strokeWidth="1.4" />
          <path d="M186 78 H210 V55 H234" stroke={p.secondary} strokeWidth="1.4" />
        </g>
      );

    default:
      return (
        <g>
          <rect x="48" y="18" width="224" height="74" rx="12" fill={p.primary} fillOpacity="0.1" stroke={p.light} strokeWidth="1.35" />
          <circle cx="102" cy="52" r="15" fill={p.primary} fillOpacity="0.24" stroke={p.light} strokeWidth="1.3" />
          <path d="M97 45 L111 52 L97 59 Z" fill={p.light} />
          <line x1="132" y1="44" x2="246" y2="44" stroke={p.light} strokeOpacity="0.7" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="132" y1="58" x2="218" y2="58" stroke={p.light} strokeOpacity="0.35" strokeWidth="2" strokeLinecap="round" />
          <rect x="64" y="78" width="192" height="5" rx="2.5" fill={p.primary} fillOpacity="0.16" />
          <rect x="64" y="78" width="112" height="5" rx="2.5" fill={p.secondary} fillOpacity="0.75" />
        </g>
      );
  }
}
