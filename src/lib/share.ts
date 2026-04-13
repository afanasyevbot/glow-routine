import type { RoutineItem } from "@/lib/db/routines";
import { CATEGORIES, TABS, TAB_KEYS } from "@/lib/constants";

// ── Canvas helpers ────────────────────────────────────────────────────────────

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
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

function drawSparkle(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, color: string, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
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

function drawDiamondGrid(ctx: CanvasRenderingContext2D, W: number, H: number) {
  ctx.save();
  ctx.globalAlpha = 0.025;
  ctx.strokeStyle = "#7b3f9e";
  ctx.lineWidth = 1;
  const spacing = 60;
  for (let x = 0; x < W + spacing; x += spacing) {
    for (let yy = 0; yy < H + spacing; yy += spacing) {
      ctx.beginPath();
      ctx.moveTo(x, yy - spacing / 2);
      ctx.lineTo(x + spacing / 2, yy);
      ctx.lineTo(x, yy + spacing / 2);
      ctx.lineTo(x - spacing / 2, yy);
      ctx.closePath();
      ctx.stroke();
    }
  }
  ctx.restore();
}

// ── Main renderer ─────────────────────────────────────────────────────────────

export async function renderRoutineCard(
  displayName: string,
  items: RoutineItem[],
  streak: number,
): Promise<Blob> {
  const W = 1080;
  const PAD = 64;
  const INNER = W - PAD * 2;

  const tabGroups = TAB_KEYS
    .map((tab) => ({ tab, items: items.filter((i) => i.tab === tab && i.is_active) }))
    .filter((g) => g.items.length > 0);

  let contentH = 440; // header
  for (const g of tabGroups) {
    contentH += 90 + g.items.length * 76 + 48;
  }
  contentH += 180; // footer

  const H = Math.max(1500, contentH);
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;

  // ── Background: deep rich gradient ──────────────────────────────────────────
  const bgGrad = ctx.createLinearGradient(0, 0, W * 0.6, H);
  bgGrad.addColorStop(0,   "#1a0a2e");  // deep indigo
  bgGrad.addColorStop(0.3, "#2d1152");  // rich purple
  bgGrad.addColorStop(0.65,"#4a1a5e");  // plum
  bgGrad.addColorStop(1,   "#1e0a20");  // near-black purple
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Subtle texture overlay
  drawDiamondGrid(ctx, W, H);

  // Large decorative orbs
  ctx.save();
  ctx.globalAlpha = 0.12;
  const orb1 = ctx.createRadialGradient(W * 0.85, H * 0.08, 0, W * 0.85, H * 0.08, 320);
  orb1.addColorStop(0, "#e040fb");
  orb1.addColorStop(1, "transparent");
  ctx.fillStyle = orb1;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = 0.1;
  const orb2 = ctx.createRadialGradient(W * 0.1, H * 0.75, 0, W * 0.1, H * 0.75, 280);
  orb2.addColorStop(0, "#ff80ab");
  orb2.addColorStop(1, "transparent");
  ctx.fillStyle = orb2;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = 0.07;
  const orb3 = ctx.createRadialGradient(W * 0.5, H * 0.4, 0, W * 0.5, H * 0.4, 400);
  orb3.addColorStop(0, "#ce93d8");
  orb3.addColorStop(1, "transparent");
  ctx.fillStyle = orb3;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();

  // Gold sparkles scattered
  const sparkles = [
    [130, 90, 18, "#ffd700", 0.9],
    [190, 145, 9, "#ffe082", 0.6],
    [110, 160, 6, "#ffd700", 0.4],
    [940, 70, 16, "#ffd700", 0.85],
    [890, 130, 10, "#ffe082", 0.5],
    [970, 155, 7, "#ffd700", 0.4],
    [W - 100, H * 0.45, 12, "#ffd700", 0.5],
    [80, H * 0.6, 9, "#ffe082", 0.45],
    [W - 160, H - 180, 14, "#ffd700", 0.7],
    [140, H - 120, 8, "#ffe082", 0.5],
    [W * 0.5, 55, 7, "#ffd700", 0.4],
    [W * 0.3, H * 0.85, 10, "#ffe082", 0.35],
  ];
  for (const [x, y, s, c, a] of sparkles) {
    drawSparkle(ctx, x as number, y as number, s as number, c as string, a as number);
  }

  // ── Top accent bar: gold gradient ───────────────────────────────────────────
  const barGrad = ctx.createLinearGradient(0, 0, W, 0);
  barGrad.addColorStop(0, "#b8860b");
  barGrad.addColorStop(0.3, "#ffd700");
  barGrad.addColorStop(0.6, "#ffe082");
  barGrad.addColorStop(1, "#b8860b");
  ctx.fillStyle = barGrad;
  ctx.fillRect(0, 0, W, 5);

  // ── Header ──────────────────────────────────────────────────────────────────
  let y = 70;

  // App name — spaced letters, gold
  const appNameGrad = ctx.createLinearGradient(0, y - 20, W, y);
  appNameGrad.addColorStop(0, "#ffd700");
  appNameGrad.addColorStop(0.5, "#ffe082");
  appNameGrad.addColorStop(1, "#ffd700");
  ctx.fillStyle = appNameGrad;
  ctx.font = "600 17px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.textAlign = "center";
  ctx.letterSpacing = "10px";
  ctx.fillText("G  L  O  W     R  O  U  T  I  N  E", W / 2, y);
  ctx.letterSpacing = "0px";
  y += 44;

  // Thin gold rule
  const lineGrad = ctx.createLinearGradient(PAD + 160, 0, W - PAD - 160, 0);
  lineGrad.addColorStop(0, "transparent");
  lineGrad.addColorStop(0.3, "#ffd700");
  lineGrad.addColorStop(0.7, "#ffd700");
  lineGrad.addColorStop(1, "transparent");
  ctx.strokeStyle = lineGrad;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(PAD + 160, y);
  ctx.lineTo(W - PAD - 160, y);
  ctx.stroke();
  y += 48;

  // User name — white, bold serif feel
  ctx.fillStyle = "#ffffff";
  ctx.font = "700 54px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText(displayName, W / 2, y);
  y += 44;

  // Subtitle — muted lavender
  ctx.fillStyle = "#c4a8d4";
  ctx.font = "300 26px -apple-system, BlinkMacSystemFont, sans-serif";
  ctx.fillText("daily skincare + vitamin routine", W / 2, y);
  y += 56;

  // Streak badge — gold pill
  if (streak > 0) {
    const emoji = streak >= 30 ? "🔥" : streak >= 7 ? "✨" : "💜";
    const streakText = `${emoji}  ${streak} day streak`;
    ctx.font = "600 26px -apple-system, BlinkMacSystemFont, sans-serif";
    const tw = ctx.measureText(streakText).width + 72;
    const px = (W - tw) / 2;
    const py = y - 30;
    const ph = 48;

    // Gold pill
    const pillGrad = ctx.createLinearGradient(px, py, px + tw, py + ph);
    pillGrad.addColorStop(0, "#b8860b");
    pillGrad.addColorStop(0.4, "#ffd700");
    pillGrad.addColorStop(0.6, "#ffe082");
    pillGrad.addColorStop(1, "#b8860b");
    ctx.fillStyle = pillGrad;
    roundRect(ctx, px, py, tw, ph, ph / 2);
    ctx.fill();

    ctx.fillStyle = "#1a0a2e";
    ctx.fillText(streakText, W / 2, y + 3);
    y += 68;
  }
  y += 24;

  // ── Routine sections ─────────────────────────────────────────────────────────
  ctx.textAlign = "left";

  const catColors: Record<string, string> = {
    cleanser:    "#60b4f0",
    toner:       "#4dc490",
    serum:       "#b09aee",
    treatment:   "#7ac080",
    moisturizer: "#f0a050",
    spf:         "#f07090",
    vitamin:     "#e080d0",
    other:       "#b0a0b8",
  };

  for (const group of tabGroups) {
    const tabInfo = TABS[group.tab];
    const cardH = 80 + group.items.length * 76;

    // Frosted glass card
    ctx.save();
    ctx.globalAlpha = 0.13;
    roundRect(ctx, PAD, y, INNER, cardH, 28);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.restore();

    // Card border — subtle gold
    ctx.save();
    ctx.globalAlpha = 0.25;
    ctx.strokeStyle = "#ffd700";
    ctx.lineWidth = 1;
    roundRect(ctx, PAD, y, INNER, cardH, 28);
    ctx.stroke();
    ctx.restore();

    // Tab label — white bold
    y += 46;
    ctx.fillStyle = "#ffffff";
    ctx.font = "700 30px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.fillText(tabInfo.label, PAD + 36, y);

    // Gold accent dot
    const lw = ctx.measureText(tabInfo.label).width;
    const dotGrad = ctx.createRadialGradient(
      PAD + 36 + lw + 18, y - 9, 0,
      PAD + 36 + lw + 18, y - 9, 7
    );
    dotGrad.addColorStop(0, "#ffe082");
    dotGrad.addColorStop(1, "#b8860b");
    ctx.fillStyle = dotGrad;
    ctx.beginPath();
    ctx.arc(PAD + 36 + lw + 18, y - 9, 6, 0, Math.PI * 2);
    ctx.fill();

    y += 10;

    // Divider — faint gold
    ctx.save();
    ctx.globalAlpha = 0.2;
    ctx.strokeStyle = "#ffd700";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(PAD + 36, y);
    ctx.lineTo(W - PAD - 36, y);
    ctx.stroke();
    ctx.restore();
    y += 18;

    // Items
    for (const item of group.items) {
      const cat = CATEGORIES[item.category as keyof typeof CATEGORIES] || CATEGORIES.other;
      y += 44;

      // Colored dot with glow
      const dotColor = catColors[item.category] || "#b0a0b8";
      ctx.save();
      ctx.shadowColor = dotColor;
      ctx.shadowBlur = 8;
      ctx.fillStyle = dotColor;
      ctx.beginPath();
      ctx.arc(PAD + 52, y - 10, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Item name — white
      ctx.fillStyle = "#f0eaf8";
      ctx.font = "500 27px -apple-system, BlinkMacSystemFont, sans-serif";
      ctx.fillText(item.name, PAD + 74, y);

      // Right label — muted lavender
      const rightText = item.dose || cat.label;
      ctx.fillStyle = "#9980b0";
      ctx.font = "400 22px -apple-system, BlinkMacSystemFont, sans-serif";
      const rw = ctx.measureText(rightText).width;
      ctx.fillText(rightText, W - PAD - 36 - rw, y);

      y += 32;
    }
    y += 48;
  }

  y += 20;

  // ── Footer ───────────────────────────────────────────────────────────────────
  // Gold rule
  ctx.save();
  const footerLine = ctx.createLinearGradient(PAD + 160, 0, W - PAD - 160, 0);
  footerLine.addColorStop(0, "transparent");
  footerLine.addColorStop(0.3, "#ffd700");
  footerLine.addColorStop(0.7, "#ffd700");
  footerLine.addColorStop(1, "transparent");
  ctx.globalAlpha = 0.5;
  ctx.strokeStyle = footerLine;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(PAD + 160, y);
  ctx.lineTo(W - PAD - 160, y);
  ctx.stroke();
  ctx.restore();
  y += 52;

  // Tagline — italic, lavender
  ctx.textAlign = "center";
  ctx.fillStyle = "#c4a8d4";
  ctx.font = "italic 300 28px Georgia, 'Times New Roman', serif";
  ctx.fillText("glow from the inside out", W / 2, y);

  // Bottom sparkle
  drawSparkle(ctx, W - 130, y + 10, 10, "#ffd700", 0.7);
  drawSparkle(ctx, 130, y + 5, 8, "#ffd700", 0.5);

  // Bottom gold bar
  ctx.fillStyle = barGrad;
  ctx.fillRect(0, H - 5, W, 5);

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
        text: `Check out ${displayName}'s skincare routine! ✨`,
        files: [file],
      });
      return true;
    } catch {
      // cancelled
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
