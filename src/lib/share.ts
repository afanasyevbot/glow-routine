import type { RoutineItem } from "@/lib/db/routines";
import { CATEGORIES, TABS, type Tab, TAB_KEYS } from "@/lib/constants";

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
  // 4-point star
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
  const W = 1080;
  const PAD = 72;
  const INNER = W - PAD * 2;

  // Pre-calculate height based on content
  const tabGroups = TAB_KEYS
    .map((tab) => ({
      tab,
      items: items.filter((i) => i.tab === tab && i.is_active),
    }))
    .filter((g) => g.items.length > 0);

  let contentH = 0;
  contentH += 380; // header area (logo, name, streak)
  for (const g of tabGroups) {
    contentH += 80; // tab header + divider
    contentH += g.items.length * 72; // items
    contentH += 40; // spacing
  }
  contentH += 160; // footer area

  const H = Math.max(1400, contentH);

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;

  // ── Background ──
  const bgGrad = ctx.createLinearGradient(0, 0, W, H);
  bgGrad.addColorStop(0, "#faf5fc");
  bgGrad.addColorStop(0.4, "#f8f0f8");
  bgGrad.addColorStop(0.7, "#fdf0f4");
  bgGrad.addColorStop(1, "#fef5f0");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Subtle decorative circles (watermark style)
  ctx.globalAlpha = 0.06;
  ctx.fillStyle = "#a066a0";
  ctx.beginPath();
  ctx.arc(W - 60, 180, 200, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(80, H - 200, 160, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Decorative sparkles
  drawSparkle(ctx, 160, 100, 14, "#d4a0d4");
  drawSparkle(ctx, 200, 130, 8, "#e0c0d0");
  drawSparkle(ctx, 920, 160, 12, "#d4a0d4");
  drawSparkle(ctx, 880, 120, 7, "#e0c0d0");
  drawSparkle(ctx, W - 120, H - 140, 10, "#d4a0d4");
  drawSparkle(ctx, 140, H - 100, 8, "#e0c0d0");

  // ── Top accent bar ──
  const barGrad = ctx.createLinearGradient(0, 0, W, 0);
  barGrad.addColorStop(0, "#c084a8");
  barGrad.addColorStop(1, "#a066a0");
  ctx.fillStyle = barGrad;
  ctx.fillRect(0, 0, W, 6);

  // ── Header ──
  let y = 80;

  // App name
  ctx.fillStyle = "#a066a0";
  ctx.font = "600 18px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.textAlign = "center";
  ctx.letterSpacing = "8px";
  ctx.fillText("G  L  O  W     R  O  U  T  I  N  E", W / 2, y);
  ctx.letterSpacing = "0px";
  y += 50;

  // Divider line
  ctx.strokeStyle = "#e0c8e0";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(PAD + 200, y);
  ctx.lineTo(W - PAD - 200, y);
  ctx.stroke();
  y += 50;

  // User name
  ctx.fillStyle = "#1c1c1e";
  ctx.font = "700 42px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText(displayName, W / 2, y);
  y += 40;

  // Subtitle
  ctx.fillStyle = "#8e8e93";
  ctx.font = "400 24px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText("daily skincare + vitamin routine", W / 2, y);
  y += 60;

  // Streak badge — pill shape
  if (streak > 0) {
    const streakText = `${streak} day streak`;
    ctx.font = "600 26px -apple-system, BlinkMacSystemFont, sans-serif";
    const streakW = ctx.measureText(streakText).width + 60;
    const pillX = (W - streakW) / 2;
    const pillY = y - 28;
    const pillH = 44;

    // Pill background
    const pillGrad = ctx.createLinearGradient(pillX, pillY, pillX + streakW, pillY);
    pillGrad.addColorStop(0, "#a066a0");
    pillGrad.addColorStop(1, "#c084a8");
    ctx.fillStyle = pillGrad;
    roundRect(ctx, pillX, pillY, streakW, pillH, pillH / 2);
    ctx.fill();

    // Pill text
    ctx.fillStyle = "#ffffff";
    ctx.fillText(streakText, W / 2, y + 2);
    y += 60;
  }
  y += 20;

  // ── Routine sections ──
  ctx.textAlign = "left";

  for (const group of tabGroups) {
    const tabInfo = TABS[group.tab];

    // Tab section card background
    const cardH = 70 + group.items.length * 72;
    roundRect(ctx, PAD, y, INNER, cardH, 24);
    ctx.fillStyle = "rgba(255, 255, 255, 0.65)";
    ctx.fill();
    ctx.strokeStyle = "#ecdcec";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Tab header
    y += 44;
    ctx.fillStyle = "#a066a0";
    ctx.font = "700 28px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.fillText(tabInfo.label, PAD + 32, y);

    // Tab header accent dot
    const labelW = ctx.measureText(tabInfo.label).width;
    ctx.fillStyle = "#c084a8";
    ctx.beginPath();
    ctx.arc(PAD + 32 + labelW + 16, y - 8, 5, 0, Math.PI * 2);
    ctx.fill();

    y += 14;

    // Divider
    ctx.strokeStyle = "#f0e6f5";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(PAD + 32, y);
    ctx.lineTo(W - PAD - 32, y);
    ctx.stroke();
    y += 12;

    // Items
    for (const item of group.items) {
      const cat = CATEGORIES[item.category as keyof typeof CATEGORIES] || CATEGORIES.other;
      y += 42;

      // Category dot
      const catColors: Record<string, string> = {
        cleanser: "#4a90c4",
        toner: "#3da870",
        serum: "#7c66c0",
        treatment: "#5a9050",
        moisturizer: "#c4822a",
        spf: "#c05070",
        vitamin: "#a066a0",
        other: "#907090",
      };
      ctx.fillStyle = catColors[item.category] || "#907090";
      ctx.beginPath();
      ctx.arc(PAD + 48, y - 10, 6, 0, Math.PI * 2);
      ctx.fill();

      // Item name
      ctx.fillStyle = "#1c1c1e";
      ctx.font = "500 26px -apple-system, BlinkMacSystemFont, sans-serif";
      ctx.fillText(item.name, PAD + 68, y);

      // Dose / category label on the right
      const rightText = item.dose || cat.label;
      ctx.fillStyle = "#8e8e93";
      ctx.font = "400 22px -apple-system, BlinkMacSystemFont, sans-serif";
      const rightW = ctx.measureText(rightText).width;
      ctx.fillText(rightText, W - PAD - 32 - rightW, y);

      y += 30;
    }
    y += 40;
  }

  y += 30;

  // ── Footer ──
  // Bottom divider
  ctx.strokeStyle = "#e0c8e0";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(PAD + 200, y);
  ctx.lineTo(W - PAD - 200, y);
  ctx.stroke();
  y += 50;

  ctx.textAlign = "center";
  ctx.fillStyle = "#c084a8";
  ctx.font = "italic 400 26px Georgia, serif";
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

  // Fallback: download
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "glow-routine.png";
  a.click();
  URL.revokeObjectURL(url);
  return false;
}
