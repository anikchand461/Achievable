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
        <linearGradient id="achievable-hex-bg" x1="4" y1="3" x2="28" y2="29" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#818CF8" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#4F46E5" stopOpacity="0.08" />
        </linearGradient>
        <linearGradient id="achievable-hex-stroke" x1="4" y1="3" x2="28" y2="29" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#A5B4FC" />
          <stop offset="100%" stopColor="#6366F1" />
        </linearGradient>
      </defs>
      <path
        d="M16 2.5L27.5 9.15V22.85L16 29.5L4.5 22.85V9.15L16 2.5Z"
        fill="url(#achievable-hex-bg)"
        stroke="url(#achievable-hex-stroke)"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <path
        d="M16 8.5L22.2 21.5H18.8L17.3 18.2H14.7L13.2 21.5H9.8L16 8.5ZM16 12.8L15.1 15.6H16.9L16 12.8Z"
        className="fill-foreground"
      />
    </svg>
  );
}
