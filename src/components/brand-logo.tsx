import { cn } from "@/lib/utils";

export function BrandLogo({
  size = 34,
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
      aria-label="Karthik Personal Universe Logo"
      className={cn("shrink-0", className)}
    >
      <rect width="64" height="64" rx="16" fill="#111216" />
      <rect
        x="1"
        y="1"
        width="62"
        height="62"
        rx="15"
        stroke="#FFFFFF"
        strokeOpacity="0.14"
        strokeWidth="2"
      />
      {/* Crisp geometric K monogram */}
      <path
        d="M17.5 17.5V46.5"
        stroke="#FAFAFA"
        strokeWidth="6.2"
        strokeLinecap="round"
      />
      <path
        d="M37 18.5L22 32L37.5 45.5"
        stroke="#FAFAFA"
        strokeWidth="6.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Signature amber status dot */}
      <circle cx="48.5" cy="45.5" r="4.2" fill="#E5A00D" />
    </svg>
  );
}
