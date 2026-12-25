interface PreviewProps {
  shelf: string;
  type?: string;
  slug?: string;
  domain?: string;
  title?: string;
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
    glow: "rgba(99,102,241,0.16)",
  },
  {
    primary: "#0EA5E9",
    light: "#7DD3FC",
    secondary: "#6366F1",
    glow: "rgba(14,165,233,0.16)",
  },
  {
    primary: "#8B5CF6",
    light: "#C4B5FD",
    secondary: "#38BDF8",
    glow: "rgba(139,92,246,0.16)",
  },
  {
    primary: "#10B981",
    light: "#6EE7B7",
    secondary: "#6366F1",
    glow: "rgba(16,185,129,0.15)",
  },
];

function hashSeed(input: string): number {
  let hash = 5381;
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 33) ^ input.charCodeAt(i);
  }
  return Math.abs(hash);
}

/**
 * Custom per-resource geometric SVG visual preview rendered on resource cards and detail pages.
 */
export function ResourcePreviewSvg({
  shelf,
  type = "Course",
  slug,
  domain,
  className = "h-28 w-full",
}: PreviewProps) {
  const seedStr = `${slug ?? shelf}-${type}-${domain ?? ""}`;
  const seed = hashSeed(seedStr);
  const palette = PALETTES[seed % PALETTES.length];
  const patternId = `grid-${seed.toString(36)}`;
  const variant = seed % 2;

  return (
    <div className={`relative overflow-hidden rounded-xl border border-line bg-background/70 ${className}`}>
      <div
        aria-hidden="true"
        style={{
          background: `radial-gradient(circle at ${variant === 0 ? "82% 20%" : "20% 24%"}, ${palette.glow}, transparent 62%)`,
        }}
        className="pointer-events-none absolute inset-0"
      />
      <svg
        viewBox="0 0 320 120"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-full w-full transition-transform duration-300 ease-out group-hover:scale-[1.03]"
        aria-hidden="true"
      >
        <defs>
          <pattern id={patternId} width="16" height="16" patternUnits="userSpaceOnUse">
            <circle cx="1" cy="1" r="0.8" fill="currentColor" className="text-foreground/10" />
          </pattern>
        </defs>
        <rect width="320" height="120" fill={`url(#${patternId})`} />
        {renderDiagram(shelf, type, variant, palette)}
      </svg>
    </div>
  );
}

function renderDiagram(shelf: string, type: string, variant: number, p: Palette) {
  if (type === "Book") {
    return (
      <g>
        <path
          d="M72 28 L160 18 L248 28 V96 L160 106 L72 96 Z"
          fill={p.primary}
          fillOpacity="0.12"
          stroke={p.light}
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <line x1="160" y1="18" x2="160" y2="106" stroke={p.light} strokeWidth="1.3" strokeOpacity="0.7" />
        <line x1="90" y1="42" x2="144" y2="38" stroke={p.light} strokeOpacity="0.6" strokeWidth="2.2" strokeLinecap="round" />
        <line x1="90" y1="54" x2="138" y2="51" stroke={p.light} strokeOpacity="0.35" strokeWidth="2" strokeLinecap="round" />
        <line x1="90" y1="66" x2="142" y2="63" stroke={p.light} strokeOpacity="0.35" strokeWidth="2" strokeLinecap="round" />
        <rect x="176" y="38" width="54" height="30" rx="6" fill={p.secondary} fillOpacity="0.18" stroke={p.secondary} strokeWidth="1.2" />
        <line x1="176" y1="80" x2="230" y2="83" stroke={p.light} strokeOpacity="0.45" strokeWidth="2" strokeLinecap="round" />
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
                y="20"
                width="72"
                height="80"
                rx="9"
                fill={accent}
                fillOpacity="0.1"
                stroke={stroke}
                strokeWidth="1.25"
                strokeOpacity="0.7"
              />
              <rect x={x + 10} y="31" width="34" height="6" rx="3" fill={stroke} fillOpacity="0.65" />
              <line x1={x + 10} y1="49" x2={x + 58} y2="49" stroke={stroke} strokeOpacity="0.35" strokeWidth="2" strokeLinecap="round" />
              <line x1={x + 10} y1="61" x2={x + 50} y2="61" stroke={stroke} strokeOpacity="0.35" strokeWidth="2" strokeLinecap="round" />
              <line x1={x + 10} y1="73" x2={x + 60} y2="73" stroke={stroke} strokeOpacity="0.35" strokeWidth="2" strokeLinecap="round" />
              <circle cx={x + 56} cy="86" r="4" fill={accent} fillOpacity="0.35" stroke={stroke} strokeWidth="1.1" />
            </g>
          );
        })}
      </g>
    );
  }

  if (type === "Article") {
    return variant === 0 ? (
      <g>
        <rect x="46" y="18" width="132" height="84" rx="10" fill={p.primary} fillOpacity="0.1" stroke={p.light} strokeWidth="1.3" />
        <rect x="60" y="30" width="80" height="7" rx="3.5" fill={p.light} fillOpacity="0.7" />
        <line x1="60" y1="48" x2="162" y2="48" stroke={p.light} strokeOpacity="0.35" strokeWidth="2" strokeLinecap="round" />
        <line x1="60" y1="59" x2="150" y2="59" stroke={p.light} strokeOpacity="0.35" strokeWidth="2" strokeLinecap="round" />
        <line x1="60" y1="70" x2="158" y2="70" stroke={p.light} strokeOpacity="0.35" strokeWidth="2" strokeLinecap="round" />
        <rect x="60" y="81" width="44" height="10" rx="5" fill={p.secondary} fillOpacity="0.24" stroke={p.secondary} strokeWidth="1" />
        <circle cx="232" cy="40" r="12" fill={p.primary} fillOpacity="0.22" stroke={p.light} strokeWidth="1.4" />
        <circle cx="268" cy="76" r="10" fill={p.secondary} fillOpacity="0.2" stroke={p.secondary} strokeWidth="1.3" />
        <circle cx="212" cy="84" r="9" fill={p.primary} fillOpacity="0.14" stroke={p.light} strokeWidth="1.2" />
        <path d="M178 52 L220 42 M232 52 L262 68 M224 50 L214 75" stroke={p.light} strokeOpacity="0.45" strokeWidth="1.3" strokeDasharray="3 3" />
      </g>
    ) : (
      <g>
        <path
          d="M34 88 C78 82, 102 36, 152 44 C194 50, 214 22, 286 28"
          stroke={p.light}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d="M34 94 C90 92, 128 66, 178 68 C222 70, 246 48, 286 52"
          stroke={p.secondary}
          strokeWidth="1.8"
          strokeDasharray="4 4"
          strokeLinecap="round"
        />
        <circle cx="152" cy="44" r="5.5" fill={p.primary} stroke="#FAFAFA" strokeWidth="1.5" />
        <circle cx="236" cy="28" r="5" fill={p.secondary} stroke="#FAFAFA" strokeWidth="1.4" />
        <rect x="44" y="20" width="74" height="22" rx="7" fill={p.primary} fillOpacity="0.18" stroke={p.light} strokeWidth="1.2" />
        <line x1="56" y1="31" x2="104" y2="31" stroke={p.light} strokeWidth="2.2" strokeLinecap="round" />
      </g>
    );
  }

  if (type === "Tool") {
    return variant === 0 ? (
      <g>
        <rect x="48" y="18" width="224" height="84" rx="11" fill={p.primary} fillOpacity="0.09" stroke={p.light} strokeWidth="1.35" />
        <line x1="48" y1="36" x2="272" y2="36" stroke={p.light} strokeOpacity="0.28" />
        <circle cx="62" cy="27" r="2.5" fill="#F43F5E" fillOpacity="0.75" />
        <circle cx="71" cy="27" r="2.5" fill="#F59E0B" fillOpacity="0.75" />
        <circle cx="80" cy="27" r="2.5" fill="#10B981" fillOpacity="0.75" />
        <path d="M64 52 L72 58 L64 64" stroke={p.secondary} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        <line x1="80" y1="58" x2="164" y2="58" stroke={p.light} strokeOpacity="0.7" strokeWidth="2.2" strokeLinecap="round" />
        <line x1="64" y1="74" x2="210" y2="74" stroke={p.light} strokeOpacity="0.35" strokeWidth="2" strokeLinecap="round" />
        <rect x="64" y="84" width="68" height="8" rx="4" fill={p.secondary} fillOpacity="0.35" />
      </g>
    ) : (
      <g>
        <path d="M52 60 H268" stroke={p.light} strokeOpacity="0.35" strokeWidth="1.6" strokeDasharray="4 4" />
        {[74, 160, 246].map((x, idx) => (
          <g key={x}>
            <rect
              x={x - 24}
              y="36"
              width="48"
              height="48"
              rx="12"
              fill={idx === 1 ? p.primary : p.secondary}
              fillOpacity={idx === 1 ? "0.24" : "0.14"}
              stroke={idx === 1 ? p.light : p.secondary}
              strokeWidth="1.4"
            />
            <path
              d={`M${x - 7} 60 L${x - 1} 66 L${x + 8} 54`}
              stroke={idx === 1 ? p.light : p.secondary}
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        ))}
      </g>
    );
  }

  // Course / Shelf-specific diagrams
  switch (shelf) {
    case "dsa":
      return (
        <g>
          <line x1="160" y1="24" x2="104" y2="58" stroke={p.light} strokeWidth="1.5" strokeOpacity="0.6" />
          <line x1="160" y1="24" x2="216" y2="58" stroke={p.light} strokeWidth="1.5" strokeOpacity="0.6" />
          <line x1="104" y1="58" x2="74" y2="94" stroke={p.primary} strokeWidth="1.5" strokeOpacity="0.45" />
          <line x1="104" y1="58" x2="134" y2="94" stroke={p.primary} strokeWidth="1.5" strokeOpacity="0.45" />
          <line x1="216" y1="58" x2="188" y2="94" stroke={p.secondary} strokeWidth="1.5" strokeOpacity="0.55" />
          <line x1="216" y1="58" x2="246" y2="94" stroke={p.primary} strokeWidth="1.5" strokeOpacity="0.45" />
          <circle cx="160" cy="24" r="11" fill={p.primary} fillOpacity="0.22" stroke={p.light} strokeWidth="1.5" />
          <circle cx="104" cy="58" r="9" fill={p.primary} fillOpacity="0.16" stroke={p.light} strokeWidth="1.3" />
          <circle cx="216" cy="58" r="9" fill={p.secondary} fillOpacity="0.18" stroke={p.secondary} strokeWidth="1.3" />
          <circle cx="74" cy="94" r="7" fill="currentColor" className="text-surface" stroke={p.primary} strokeWidth="1.2" />
          <circle cx="134" cy="94" r="7" fill="currentColor" className="text-surface" stroke={p.primary} strokeWidth="1.2" />
          <circle cx="188" cy="94" r="7" fill={p.secondary} fillOpacity="0.25" stroke={p.secondary} strokeWidth="1.3" />
          <circle cx="246" cy="94" r="7" fill="currentColor" className="text-surface" stroke={p.primary} strokeWidth="1.2" />
        </g>
      );

    case "system-design":
    case "backend":
      return (
        <g>
          <rect x="34" y="44" width="52" height="32" rx="8" fill={p.primary} fillOpacity="0.16" stroke={p.light} strokeWidth="1.4" />
          <rect x="134" y="24" width="52" height="28" rx="8" fill={p.primary} fillOpacity="0.22" stroke={p.light} strokeWidth="1.4" />
          <rect x="134" y="68" width="52" height="28" rx="8" fill={p.secondary} fillOpacity="0.15" stroke={p.secondary} strokeWidth="1.4" />
          <rect x="234" y="44" width="52" height="32" rx="8" fill={p.primary} fillOpacity="0.14" stroke={p.light} strokeWidth="1.4" />
          <path d="M86 60 H110 V38 H134" stroke={p.light} strokeWidth="1.4" strokeDasharray="3 3" />
          <path d="M86 60 H110 V82 H134" stroke={p.secondary} strokeWidth="1.4" strokeDasharray="3 3" />
          <path d="M186 38 H210 V60 H234" stroke={p.light} strokeWidth="1.4" />
          <path d="M186 82 H210 V60 H234" stroke={p.secondary} strokeWidth="1.4" />
          <circle cx="110" cy="60" r="3" fill={p.light} />
          <circle cx="210" cy="60" r="3" fill={p.secondary} />
        </g>
      );

    case "ai-engineering":
    case "ai-ml":
    case "agent-skills":
      return (
        <g>
          {[32, 60, 88].map((y) => (
            <circle key={`l-${y}`} cx="74" cy={y} r="6.5" fill={p.primary} fillOpacity="0.2" stroke={p.light} strokeWidth="1.3" />
          ))}
          {[24, 48, 72, 96].map((y) => (
            <circle key={`m-${y}`} cx="160" cy={y} r="6.5" fill={p.light} fillOpacity="0.25" stroke={p.light} strokeWidth="1.3" />
          ))}
          {[44, 76].map((y) => (
            <circle key={`r-${y}`} cx="246" cy={y} r="7.5" fill={p.secondary} fillOpacity="0.2" stroke={p.secondary} strokeWidth="1.4" />
          ))}
          {[32, 60, 88].map((y1) =>
            [24, 48, 72, 96].map((y2) => (
              <line key={`a-${y1}-${y2}`} x1="81" y1={y1} x2="153" y2={y2} stroke={p.light} strokeOpacity="0.22" strokeWidth="1" />
            ))
          )}
          {[24, 48, 72, 96].map((y1) =>
            [44, 76].map((y2) => (
              <line key={`b-${y1}-${y2}`} x1="167" y1={y1} x2="238" y2={y2} stroke={p.secondary} strokeOpacity="0.28" strokeWidth="1.1" />
            ))
          )}
        </g>
      );

    default:
      return (
        <g>
          <rect x="48" y="20" width="224" height="80" rx="12" fill={p.primary} fillOpacity="0.1" stroke={p.light} strokeWidth="1.35" />
          <circle cx="102" cy="56" r="16" fill={p.primary} fillOpacity="0.24" stroke={p.light} strokeWidth="1.3" />
          <path d="M97 49 L111 56 L97 63 Z" fill={p.light} />
          <line x1="132" y1="48" x2="246" y2="48" stroke={p.light} strokeOpacity="0.7" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="132" y1="62" x2="218" y2="62" stroke={p.light} strokeOpacity="0.35" strokeWidth="2" strokeLinecap="round" />
          <rect x="64" y="82" width="192" height="6" rx="3" fill={p.primary} fillOpacity="0.16" />
          <rect x="64" y="82" width="112" height="6" rx="3" fill={p.secondary} fillOpacity="0.75" />
        </g>
      );
  }
}
