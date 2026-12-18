import React from "react";

interface RivaLogoProps {
  variant?: "burgundy" | "cream" | "ink";
  compact?: boolean;
  className?: string;
}

export function RivaLogo({
  variant = "burgundy",
  compact = false,
  className = "",
}: RivaLogoProps) {
  const colorMap = {
    burgundy: "#6B0F24",
    cream: "#FAF5F0",
    ink: "#231115",
  };
  const strokeColor = colorMap[variant];

  return (
    <div
      className={`inline-flex items-center gap-2.5 select-none ${className}`}
      dir="ltr"
    >
      {/* Intertwined RV Monogram inspired by Riva Step brand logo */}
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={compact ? "w-8 h-8 shrink-0" : "w-10 h-10 shrink-0"}
        aria-hidden="true"
      >
        <path
          d="M17 48V15H29.5C36.8 15 41.5 18.8 41.5 24.8C41.5 30.2 37.4 33.8 30.5 34.4L24.5 34.8"
          stroke={strokeColor}
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M24.5 33.5L39.5 51.5L51.5 23.5C52.4 21.4 53.6 19.8 55 18.8"
          stroke={strokeColor}
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="17" cy="15" r="1.4" fill={strokeColor} />
      </svg>

      <div className="flex flex-col leading-none">
        <span
          className={`font-editorial font-semibold tracking-[0.26em] uppercase ${
            compact ? "text-sm sm:text-base" : "text-base sm:text-lg"
          }`}
          style={{ color: strokeColor }}
        >
          RIVA
        </span>
        <span
          className={`font-num font-semibold tracking-[0.42em] uppercase mt-0.5 ${
            compact ? "text-[8px]" : "text-[9px]"
          }`}
          style={{ color: variant === "cream" ? "#E2C693" : "#C59B5F" }}
        >
          STEP
        </span>
      </div>
    </div>
  );
}
