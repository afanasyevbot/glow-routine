interface BadgeIconProps {
  icon: string;
  earned: boolean;
  color: string;
  size?: number;
}

export function BadgeIcon({ icon, earned, color, size = 28 }: BadgeIconProps) {
  const stroke = earned ? color : "#c0c0c0";
  const fill = earned ? color : "none";
  const fillLight = earned ? `${color}22` : "none";
  const s = { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke, strokeWidth: "1.8", strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

  switch (icon) {
    case "sparkle":
      return (
        <svg {...s}>
          <path d="M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8z" fill={fillLight} />
        </svg>
      );
    case "fire":
      return (
        <svg {...s}>
          <path d="M12 2c.5 3.5 4 6 4 10a6 6 0 1 1-8.5-5.5C8 8 10 6 12 2z" fill={fillLight} />
        </svg>
      );
    case "crown":
      return (
        <svg {...s}>
          <path d="M2 18l3-12 5 6 2-8 2 8 5-6 3 12z" fill={fillLight} />
          <line x1="2" y1="18" x2="22" y2="18" />
        </svg>
      );
    case "star":
      return (
        <svg {...s}>
          <path d="M12 2l3.09 6.26L22 9.27l-5 4.87L18.18 22 12 18.27 5.82 22 7 14.14 2 9.27l6.91-1.01z" fill={fillLight} />
        </svg>
      );
    case "gem":
      return (
        <svg {...s}>
          <path d="M6 3h12l4 7-10 12L2 10z" fill={fillLight} />
          <path d="M2 10h20" />
          <path d="M12 22L8 10l4-7 4 7z" fill={fill} fillOpacity={earned ? 0.15 : 0} />
        </svg>
      );
    case "heart":
      return (
        <svg {...s}>
          <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" fill={fillLight} />
        </svg>
      );
    default:
      return null;
  }
}
