export function BrandMark({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="campushive-hex-bg" x1="4" y1="3" x2="28" y2="29" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#818CF8" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#4F46E5" stopOpacity="0.1" />
        </linearGradient>
        <linearGradient id="campushive-hex-stroke" x1="4" y1="3" x2="28" y2="29" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#A5B4FC" />
          <stop offset="100%" stopColor="#6366F1" />
        </linearGradient>
      </defs>
      <path
        d="M16 2.5L27.5 9.15V22.85L16 29.5L4.5 22.85V9.15L16 2.5Z"
        fill="url(#campushive-hex-bg)"
        stroke="url(#campushive-hex-stroke)"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      {/* Crisp geometric hive C mark */}
      <path
        d="M20.5 12.2A5.8 5.8 0 1 0 20.5 19.8"
        className="stroke-foreground"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <circle cx="20.8" cy="16" r="1.6" fill="#6366F1" />
    </svg>
  );
}
