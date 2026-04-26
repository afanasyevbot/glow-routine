import type { RoutineItem } from "@/lib/db/routines";
import { CATEGORIES, TABS, TAB_KEYS, type Tab } from "@/lib/constants";

// ── Design tokens ──
// All visual constants live here so design tweaks don't require editing
// renderRoutineCard. computeCardLayout() is the pure layout calculator
// — snapshot-tested to catch unintended layout drift.

export const SHARE_CARD_THEME = {
  width: 1080,
  pad: 72,
  topBarH: 6,
  colors: {
    bgGradientStops: [
      [0, "#faf5fc"],
      [0.4, "#f8f0f8"],
      [0.7, "#fdf0f4"],
      [1, "#fef5f0"],
    ] as const,
    accent: "#a066a0",
    accentLight: "#c084a8",
    cardBg: "rgba(255, 255, 255, 0.65)",
    cardBorder: "#ecdcec",
    divider: "#e0c8e0",
    dividerLight: "#f0e6f5",
    text: "#1c1c1e",
    textMuted: "#8e8e93",
    sparkle: "#d4a0d4",
    sparkleSoft: "#e0c0d0",
    pillText: "#ffffff",
    decorativeCircle: "#a066a0",
  },
  category: {
    cleanser: "#4a90c4",
    toner: "#3da870",
    serum: "#7c66c0",
    treatment: "#5a9050",
    moisturizer: "#c4822a",
    spf: "#c05070",
    vitamin: "#a066a0",
    other: "#907090",
  } as Record<string, string>,
  fonts: {
    sans: "-apple-system, BlinkMacSystemFont, sans-serif",
    serif: "Georgia, serif",
  },
  layout: {
    headerH: 380,
    tabHeaderH: 80,
    itemRowH: 72,
    tabSpacingH: 40,
    footerH: 160,
    minH: 1400,
    cardRadius: 24,
    pillH: 44,
    streakPadX: 60,
    dividerInset: 200,
    sectionInset: 32,
    itemDotInset: 48,
    itemTextInset: 68,
  },
} as const;

export interface CardTabGroup {
  tab: Tab;
  items: RoutineItem[];
}

export interface CardLayout {
  width: number;
  height: number;
  tabGroups: CardTabGroup[];
}

/**
 * Pure layout calculator: groups active items by tab and computes total height.
 * Snapshot-tested to catch unintended layout drift.
 */
export function computeCardLayout(items: RoutineItem[]): CardLayout {
  const L = SHARE_CARD_THEME.layout;
  const tabGroups = TAB_KEYS
    .map((tab) => ({ tab, items: items.filter((i) => i.tab === tab && i.is_active) }))
    .filter((g) => g.items.length > 0);

  let contentH = L.headerH + L.footerH;
  for (const g of tabGroups) {
    contentH += L.tabHeaderH + g.items.length * L.itemRowH + L.tabSpacingH;
  }

  return {
    width: SHARE_CARD_THEME.width,
    height: Math.max(L.minH, contentH),
    tabGroups,
  };
}

// ── Canvas helpers ──

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, w: number, h: number, r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawSparkle(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, color: string) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx, cy - size);
  ctx.quadraticCurveTo(cx + size * 0.15, cy - size * 0.15, cx + size, cy);
  ctx.quadraticCurveTo(cx + size * 0.15, cy + size * 0.15, cx, cy + size);
  ctx.quadraticCurveTo(cx - size * 0.15, cy + size * 0.15, cx - size, cy);
  ctx.quadraticCurveTo(cx - size * 0.15, cy - size * 0.15, cx, cy - size);
  ctx.fill();
  ctx.restore();
}

// ── Main renderer ──

export async function renderRoutineCard(
  displayName: string,
  items: RoutineItem[],
  streak: number,
): Promise<Blob> {
  const T = SHARE_CARD_THEME;
  const C = T.colors;
  const L = T.layout;
  const F = T.fonts;
  const layout = computeCardLayout(items);
  const W = layout.width;
  const H = layout.height;
  const PAD = T.pad;
  const INNER = W - PAD * 2;

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;

  // ── Background ──
  const bgGrad = ctx.createLinearGradient(0, 0, W, H);
  for (const [stop, color] of C.bgGradientStops) bgGrad.addColorStop(stop, color);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Subtle decorative circles (watermark style)
  ctx.globalAlpha = 0.06;
  ctx.fillStyle = C.decorativeCircle;
  ctx.beginPath();
  ctx.arc(W - 60, 180, 200, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(80, H - 200, 160, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Decorative sparkles
  drawSparkle(ctx, 160, 100, 14, C.sparkle);
  drawSparkle(ctx, 200, 130, 8, C.sparkleSoft);
  drawSparkle(ctx, 920, 160, 12, C.sparkle);
  drawSparkle(ctx, 880, 120, 7, C.sparkleSoft);
  drawSparkle(ctx, W - 120, H - 140, 10, C.sparkle);
  drawSparkle(ctx, 140, H - 100, 8, C.sparkleSoft);

  // ── Top accent bar ──
  const barGrad = ctx.createLinearGradient(0, 0, W, 0);
  barGrad.addColorStop(0, C.accentLight);
  barGrad.addColorStop(1, C.accent);
  ctx.fillStyle = barGrad;
  ctx.fillRect(0, 0, W, T.topBarH);

  // ── Header ──
  let y = 80;

  // App name
  ctx.fillStyle = C.accent;
  ctx.font = `600 18px ${F.sans}`;
  ctx.textAlign = "center";
  ctx.letterSpacing = "8px";
  ctx.fillText("G  L  O  W     R  O  U  T  I  N  E", W / 2, y);
  ctx.letterSpacing = "0px";
  y += 50;

  // Divider line
  ctx.strokeStyle = C.divider;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(PAD + L.dividerInset, y);
  ctx.lineTo(W - PAD - L.dividerInset, y);
  ctx.stroke();
  y += 50;

  // User name
  ctx.fillStyle = C.text;
  ctx.font = `700 42px ${F.sans}`;
  ctx.fillText(displayName, W / 2, y);
  y += 40;

  // Subtitle
  ctx.fillStyle = C.textMuted;
  ctx.font = `400 24px ${F.sans}`;
  ctx.fillText("daily skincare + vitamin routine", W / 2, y);
  y += 60;

  // Streak badge — pill shape
  if (streak > 0) {
    const streakText = `${streak} day streak`;
    ctx.font = `600 26px ${F.sans}`;
    const streakW = ctx.measureText(streakText).width + L.streakPadX;
    const pillX = (W - streakW) / 2;
    const pillY = y - 28;
    const pillH = L.pillH;

    const pillGrad = ctx.createLinearGradient(pillX, pillY, pillX + streakW, pillY);
    pillGrad.addColorStop(0, C.accent);
    pillGrad.addColorStop(1, C.accentLight);
    ctx.fillStyle = pillGrad;
    roundRect(ctx, pillX, pillY, streakW, pillH, pillH / 2);
    ctx.fill();

    ctx.fillStyle = C.pillText;
    ctx.fillText(streakText, W / 2, y + 2);
    y += 60;
  }
  y += 20;

  // ── Routine sections ──
  ctx.textAlign = "left";

  for (const group of layout.tabGroups) {
    const tabInfo = TABS[group.tab];

    const cardH = 70 + group.items.length * L.itemRowH;
    roundRect(ctx, PAD, y, INNER, cardH, L.cardRadius);
    ctx.fillStyle = C.cardBg;
    ctx.fill();
    ctx.strokeStyle = C.cardBorder;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Tab header
    y += 44;
    ctx.fillStyle = C.accent;
    ctx.font = `700 28px ${F.sans}`;
    ctx.fillText(tabInfo.label, PAD + L.sectionInset, y);

    // Tab header accent dot
    const labelW = ctx.measureText(tabInfo.label).width;
    ctx.fillStyle = C.accentLight;
    ctx.beginPath();
    ctx.arc(PAD + L.sectionInset + labelW + 16, y - 8, 5, 0, Math.PI * 2);
    ctx.fill();

    y += 14;

    // Divider
    ctx.strokeStyle = C.dividerLight;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(PAD + L.sectionInset, y);
    ctx.lineTo(W - PAD - L.sectionInset, y);
    ctx.stroke();
    y += 12;

    // Items
    for (const item of group.items) {
      const cat = CATEGORIES[item.category as keyof typeof CATEGORIES] || CATEGORIES.other;
      y += 42;

      ctx.fillStyle = T.category[item.category] || T.category.other;
      ctx.beginPath();
      ctx.arc(PAD + L.itemDotInset, y - 10, 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = C.text;
      ctx.font = `500 26px ${F.sans}`;
      ctx.fillText(item.name, PAD + L.itemTextInset, y);

      const rightText = item.dose || cat.label;
      ctx.fillStyle = C.textMuted;
      ctx.font = `400 22px ${F.sans}`;
      const rightW = ctx.measureText(rightText).width;
      ctx.fillText(rightText, W - PAD - L.sectionInset - rightW, y);

      y += 30;
    }
    y += 40;
  }

  y += 30;

  // ── Footer ──
  ctx.strokeStyle = C.divider;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(PAD + L.dividerInset, y);
  ctx.lineTo(W - PAD - L.dividerInset, y);
  ctx.stroke();
  y += 50;

  ctx.textAlign = "center";
  ctx.fillStyle = C.accentLight;
  ctx.font = `italic 400 26px ${F.serif}`;
  ctx.fillText("glow from the inside out", W / 2, y);

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob!), "image/png");
  });
}

export async function shareRoutineCard(blob: Blob, displayName: string): Promise<boolean> {
  const file = new File([blob], "glow-routine.png", { type: "image/png" });

  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({
        title: "My GLOW Routine",
        text: `Check out ${displayName}'s skincare routine!`,
        files: [file],
      });
      return true;
    } catch {
      // User cancelled share — fall through to download
    }
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "glow-routine.png";
  a.click();
  URL.revokeObjectURL(url);
  return false;
}
