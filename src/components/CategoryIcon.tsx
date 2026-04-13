// Minimalist line-art SVG icons for each skincare category

const COLORS: Record<string, string> = {
  cleanser: "#4a90c4",
  toner: "#3da870",
  serum: "#7c66c0",
  treatment: "#5a9050",
  moisturizer: "#c4822a",
  spf: "#c05070",
  vitamin: "#a066a0",
  other: "#907090",
};

interface CategoryIconProps {
  category: string;
  size?: number;
}

export function CategoryIcon({ category, size = 20 }: CategoryIconProps) {
  const color = COLORS[category] ?? COLORS.other;
  const shared = {
    width: size,
    height: size,
    viewBox: "0 0 20 20",
    fill: "none",
    stroke: color,
    strokeWidth: "1.5",
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };

  switch (category) {
    case "cleanser":
      // Foam bubbles
      return (
        <svg {...shared}>
          <circle cx="7.5" cy="13" r="3" />
          <circle cx="13" cy="10.5" r="3.5" />
          <circle cx="8" cy="6.5" r="2" />
        </svg>
      );

    case "toner":
      // Water droplet
      return (
        <svg {...shared}>
          <path d="M10 2C10 2 4 8.5 4 12.5a6 6 0 0 0 12 0C16 8.5 10 2 10 2z" />
        </svg>
      );

    case "serum":
      // Dropper bottle with pipette angled out and drop
      return (
        <svg {...shared} stroke="none">
          {/* Bottle body */}
          <rect x="5" y="10" width="8" height="8" rx="2" stroke={color} strokeWidth="1.5" />
          {/* Bottle neck */}
          <rect x="7" y="7.5" width="4" height="3" rx="0.8" stroke={color} strokeWidth="1.5" />
          {/* Dropper angled out */}
          <line x1="10" y1="7.5" x2="15.5" y2="2" stroke={color} strokeWidth="1.5" strokeLinecap="round" />
          {/* Dropper grip */}
          <rect x="15" y="0.5" width="3.5" height="2.5" rx="1" transform="rotate(-45 16.75 1.75)" stroke={color} strokeWidth="1.2" />
          {/* Drop */}
          <path d="M15.5 4.5c0 0-0.8 1-0.8 1.5a0.8 0.8 0 0 0 1.6 0c0-0.5-0.8-1.5-0.8-1.5z" fill={color} />
        </svg>
      );

    case "treatment":
      // Botanical leaf with vein
      return (
        <svg {...shared}>
          <path d="M10 17C10 17 3 13.5 3 7c0 0 3.5-4 7-4s7 4 7 4c0 6.5-7 10-7 10z" />
          <path d="M10 17V9" />
          <path d="M10 13L7 10" />
          <path d="M10 10L13 7" />
        </svg>
      );

    case "moisturizer":
      // Glass jar with lid
      return (
        <svg {...shared}>
          <rect x="4" y="9" width="12" height="8.5" rx="2" />
          <rect x="5" y="6" width="10" height="3" rx="1" />
          <line x1="6.5" y1="13.5" x2="13.5" y2="13.5" />
        </svg>
      );

    case "spf":
      // Minimal sun — circle with 8 short rays
      return (
        <svg {...shared}>
          <circle cx="10" cy="10" r="3.5" />
          <line x1="10" y1="1.5" x2="10" y2="3.5" />
          <line x1="10" y1="16.5" x2="10" y2="18.5" />
          <line x1="1.5" y1="10" x2="3.5" y2="10" />
          <line x1="16.5" y1="10" x2="18.5" y2="10" />
          <line x1="4.1" y1="4.1" x2="5.5" y2="5.5" />
          <line x1="14.5" y1="14.5" x2="15.9" y2="15.9" />
          <line x1="4.1" y1="15.9" x2="5.5" y2="14.5" />
          <line x1="14.5" y1="5.5" x2="15.9" y2="4.1" />
        </svg>
      );

    case "vitamin":
      // Diagonal two-tone capsule
      return (
        <svg {...shared} stroke="none">
          <g transform="rotate(-45 10 10)">
            {/* Left half — soft green */}
            <path d="M3 10a3 3 0 0 1 3-3h4v6H6a3 3 0 0 1-3-3z" fill="#7cb87c" />
            {/* Right half — soft pink */}
            <path d="M10 7h4a3 3 0 0 1 0 6h-4V7z" fill="#c084a8" />
            {/* Outline */}
            <rect x="3" y="7" width="14" height="6" rx="3" stroke={color} strokeWidth="1.3" fill="none" />
            {/* Center divider */}
            <line x1="10" y1="7" x2="10" y2="13" stroke={color} strokeWidth="1" />
          </g>
        </svg>
      );

    default:
      // 4-point sparkle for "other"
      return (
        <svg {...shared}>
          <path d="M10 2v4M10 14v4M2 10h4M14 10h4" />
          <path d="M4.93 4.93l2.12 2.12M12.95 12.95l2.12 2.12M4.93 15.07l2.12-2.12M12.95 7.05l2.12-2.12" />
        </svg>
      );
  }
}
