export function HeroOrbitalBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-[520px] w-[820px] overflow-visible"
    >
      {/* Breathing Indigo Radial Aura */}
      <div className="animate-pulse-aura absolute left-1/2 top-12 h-80 w-80 -translate-x-1/2 rounded-full bg-indigo-500/25 blur-3xl" />

      {/* Outer Precision Vault Dial */}
      <svg
        viewBox="0 0 500 500"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="animate-spin-slow mx-auto h-[460px] w-[460px] opacity-55"
      >
        <defs>
          <linearGradient id="orbital-arc" x1="60" y1="60" x2="440" y2="440" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#818CF8" stopOpacity="0.9" />
            <stop offset="50%" stopColor="#6366F1" stopOpacity="0.1" />
            <stop offset="100%" stopColor="#A5B4FC" stopOpacity="0.7" />
          </linearGradient>
        </defs>
        <circle
          cx="250"
          cy="250"
          r="210"
          stroke="url(#orbital-arc)"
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

      {/* Inner Counter-Rotating Ring */}
      <svg
        viewBox="0 0 500 500"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="animate-spin-reverse-slow absolute left-1/2 top-0 -translate-x-1/2 h-[460px] w-[460px] opacity-45"
      >
        <circle
          cx="250"
          cy="250"
          r="155"
          stroke="rgba(255, 255, 255, 0.16)"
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
  );
}

export function StackedLayersSvg({ className = "h-56 w-60" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 240 230"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="slab-top" x1="40" y1="20" x2="200" y2="100" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#818CF8" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#6366F1" stopOpacity="0.22" />
        </linearGradient>
        <linearGradient id="slab-mid" x1="40" y1="70" x2="200" y2="150" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#27272E" />
          <stop offset="100%" stopColor="#141418" />
        </linearGradient>
      </defs>

      {/* Glowing Indigo Pedestal */}
      <ellipse cx="120" cy="196" rx="76" ry="18" fill="#6366F1" fillOpacity="0.28" className="animate-pulse-aura" />

      {/* Layer 5 (Base) */}
      <g>
        <path d="M120 144L194 172L120 200L46 172L120 144Z" fill="#121215" stroke="rgba(255,255,255,0.18)" strokeWidth="1.2" strokeLinejoin="round" />
        <path d="M46 172L120 200V207L46 179V172Z" fill="#09090B" />
        <path d="M194 172L120 200V207L194 179V172Z" fill="#18181D" />
      </g>

      {/* Layer 4 */}
      <g className="animate-stack-4">
        <path d="M120 122L194 150L120 178L46 150L120 122Z" fill="#16161B" stroke="rgba(255,255,255,0.22)" strokeWidth="1.2" strokeLinejoin="round" />
        <path d="M46 150L120 178V184L46 156V150Z" fill="#0D0D11" />
        <path d="M194 150L120 178V184L194 156V150Z" fill="#1E1E25" />
      </g>

      {/* Layer 3 */}
      <g className="animate-stack-3">
        <path d="M120 100L194 128L120 156L46 128L120 100Z" fill="url(#slab-mid)" stroke="rgba(165,180,252,0.35)" strokeWidth="1.25" strokeLinejoin="round" />
        <path d="M46 128L120 156V162L46 134V128Z" fill="#101015" />
        <path d="M194 128L120 156V162L194 134V128Z" fill="#23232C" />
      </g>

      {/* Layer 2 */}
      <g className="animate-stack-2">
        <path d="M120 78L194 106L120 134L46 106L120 78Z" fill="#1E1E26" stroke="rgba(165,180,252,0.55)" strokeWidth="1.35" strokeLinejoin="round" />
        <path d="M46 106L120 134V139L46 111V106Z" fill="#13131A" />
        <path d="M194 106L120 134V139L194 111V106Z" fill="#282834" />
      </g>

      {/* Layer 1 (Top Active Indigo Shield) */}
      <g className="animate-stack-1">
        <path d="M120 52L194 80L120 108L46 80L120 52Z" fill="url(#slab-top)" stroke="#A5B4FC" strokeWidth="1.6" strokeLinejoin="round" />
        <circle cx="120" cy="80" r="12" fill="#6366F1" fillOpacity="0.6" stroke="#E0E7FF" strokeWidth="1.4" />
        <path d="M115 80L118.5 83.5L125.5 76.5" stroke="#FAFAFA" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  );
}

export function SgpaChartSvg({ className = "h-24 w-full" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 280 96"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="sgpa-area" x1="140" y1="12" x2="140" y2="88" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6366F1" stopOpacity="0.42" />
          <stop offset="100%" stopColor="#6366F1" stopOpacity="0" />
        </linearGradient>
      </defs>
      <line x1="8" y1="24" x2="272" y2="24" stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" />
      <line x1="8" y1="54" x2="272" y2="54" stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" />
      <path
        d="M12 72 C52 68, 72 44, 108 46 C144 48, 166 24, 202 26 C230 28, 250 14, 268 14 L268 88 L12 88 Z"
        fill="url(#sgpa-area)"
      />
      <path
        d="M12 72 C52 68, 72 44, 108 46 C144 48, 166 24, 202 26 C230 28, 250 14, 268 14"
        stroke="#818CF8"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <circle cx="108" cy="46" r="3.5" fill="#121215" stroke="#818CF8" strokeWidth="2" />
      <circle cx="202" cy="26" r="3.5" fill="#121215" stroke="#818CF8" strokeWidth="2" />
      <circle cx="268" cy="14" r="4.5" fill="#6366F1" stroke="#FAFAFA" strokeWidth="1.5" />
    </svg>
  );
}

export function CompanionBlobSvg({
  variant = "indigo",
  className = "h-16 w-16",
}: {
  variant?: "indigo" | "emerald" | "amber" | "sky";
  className?: string;
}) {
  const palette = {
    indigo: { body: "#6366F1", highlight: "#A5B4FC", cheek: "#818CF8" },
    emerald: { body: "#10B981", highlight: "#6EE7B7", cheek: "#34D399" },
    amber: { body: "#F59E0B", highlight: "#FDE68A", cheek: "#FBBF24" },
    sky: { body: "#0EA5E9", highlight: "#7DD3FC", cheek: "#38BDF8" },
  }[variant];

  return (
    <svg
      viewBox="0 0 80 80"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Cute geometric helper body */}
      <rect
        x="12"
        y="14"
        width="56"
        height="54"
        rx="24"
        fill={palette.body}
      />
      <ellipse
        cx="28"
        cy="24"
        rx="10"
        ry="5"
        transform="rotate(-18 28 24)"
        fill={palette.highlight}
        fillOpacity="0.4"
      />
      {/* Expressive eyes */}
      <circle cx="31" cy="39" r="4" fill="#09090B" />
      <circle cx="49" cy="39" r="4" fill="#09090B" />
      <circle cx="32.3" cy="37.7" r="1.4" fill="#FAFAFA" />
      <circle cx="50.3" cy="37.7" r="1.4" fill="#FAFAFA" />
      {/* Friendly smile */}
      <path
        d="M34 48C36.5 51.5 43.5 51.5 46 48"
        stroke="#09090B"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      {/* Subtle feet */}
      <rect x="25" y="65" width="9" height="6" rx="3" fill={palette.body} />
      <rect x="46" y="65" width="9" height="6" rx="3" fill={palette.body} />
    </svg>
  );
}

