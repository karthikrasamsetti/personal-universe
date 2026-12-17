import { cn } from "@/lib/utils";

export function BrandLogo({
  size = 36,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Personal Universe Logo"
      className={cn("shrink-0", className)}
    >
      <defs>
        <linearGradient
          id="puBgGrad"
          x1="8"
          y1="6"
          x2="56"
          y2="58"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#171d2e" />
          <stop offset="100%" stopColor="#07090e" />
        </linearGradient>
        <radialGradient id="puAmberGlow" cx="50%" cy="45%" r="52%">
          <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#fbbf24" stopOpacity="0" />
        </radialGradient>
        <linearGradient
          id="puGoldStar"
          x1="20"
          y1="16"
          x2="46"
          y2="48"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#fde68a" />
          <stop offset="55%" stopColor="#fbbf24" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>
      </defs>

      <rect
        x="2"
        y="2"
        width="60"
        height="60"
        rx="16"
        fill="url(#puBgGrad)"
        stroke="#fbbf24"
        strokeOpacity="0.4"
        strokeWidth="2"
      />
      <rect x="2" y="2" width="60" height="60" rx="16" fill="url(#puAmberGlow)" />

      <g transform="rotate(-26 32 32)">
        <ellipse
          cx="32"
          cy="32"
          rx="22"
          ry="9.5"
          stroke="url(#puGoldStar)"
          strokeWidth="2.4"
          strokeOpacity="0.9"
        />
        <circle cx="51" cy="27.5" r="3.4" fill="#38bdf8" />
      </g>

      <path
        d="M32 14C33.6 24.4 39.6 30.4 50 32C39.6 33.6 33.6 39.6 32 50C30.4 39.6 24.4 33.6 14 32C24.4 30.4 30.4 24.4 32 14Z"
        fill="url(#puGoldStar)"
      />
      <circle cx="32" cy="32" r="3.2" fill="#07090e" />
      <circle cx="32" cy="32" r="1.6" fill="#fde68a" />
    </svg>
  );
}
