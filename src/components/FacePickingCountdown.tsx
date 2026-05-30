"use client";

import { useState, useEffect } from "react";
import { Card } from "@/components/ui/Card";

const LEXI_USER_ID = "76bc4634-a8b5-4db5-a9ad-79f817de98de";
const START = new Date("2026-05-29T00:00:00");
const GOAL = new Date("2026-08-29T00:00:00");
const STORAGE_KEY = "nopick_checkins";

const R = 48;
const SW = 7;
const SZ = 120;
const CX = SZ / 2;
const CIRC = 2 * Math.PI * R;
// SVG path length of the checkmark M6 14.5 L11.5 20 L22 9
const CHECK_LEN = 23.4;

// 8 sparks: angle from top clockwise, start on ring edge, fly outward
const SPARKS = [0, 45, 90, 135, 180, 225, 270, 315].map((deg, i) => {
  const rad = (deg * Math.PI) / 180;
  const sx = CX + Math.sin(rad) * R;
  const sy = CX - Math.cos(rad) * R;
  const dx = Math.sin(rad) * 20;
  const dy = -Math.cos(rad) * 20;
  return { sx, sy, dx, dy, size: i % 2 === 0 ? 4 : 3, color: i % 2 === 0 ? "#a066a0" : "#c084a8", delay: i * 18 };
});

function dateKey(d: Date) {
  return d.toISOString().slice(0, 10);
}

function SparkleIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden>
      <path d="M6 0.5L7.06 4.44L11 6L7.06 7.56L6 11.5L4.94 7.56L1 6L4.94 4.44L6 0.5Z" fill="#a066a0" />
    </svg>
  );
}

function NoTouchIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden>
      <rect x="7.5" y="3" width="3" height="8" rx="1.5" fill="#c084a8" />
      <rect x="4.5" y="9" width="9" height="6" rx="2" fill="#c084a8" />
      <circle cx="13.5" cy="4.5" r="3.75" stroke="#a066a0" strokeWidth="1.25" fill="none" />
      <line x1="11.15" y1="2.15" x2="15.85" y2="6.85" stroke="#a066a0" strokeWidth="1.25" strokeLinecap="round" />
    </svg>
  );
}

export function FacePickingCountdown({ userId }: { userId: string | null }) {
  const [checkins, setCheckins] = useState<string[]>([]);
  const [bursting, setBursting] = useState(false);
  const [checkDrawn, setCheckDrawn] = useState(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      const raw: string[] = stored ? JSON.parse(stored) : [];
      // Purge any check-ins that predate the official start date
      const startStr = dateKey(START);
      const cleaned = raw.filter((d) => d >= startStr);
      setCheckins(cleaned);
      if (cleaned.length !== raw.length) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(cleaned));
      }
    } catch {
      setCheckins([]);
    }
  }, []);

  if (userId !== LEXI_USER_ID) return null;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayStr = dateKey(today);
  const isCheckedToday = checkins.includes(todayStr);
  const notStartedYet = todayStr < dateKey(START);

  const totalDays = Math.round((GOAL.getTime() - START.getTime()) / 86_400_000);
  const daysPassed = Math.max(0, Math.round((today.getTime() - START.getTime()) / 86_400_000));
  const daysLeft = Math.max(0, Math.round((GOAL.getTime() - (notStartedYet ? START : today).getTime()) / 86_400_000));
  const dayNumber = daysPassed + 1;
  const goalLabel = GOAL.toLocaleDateString("en-US", { month: "long", day: "numeric" });
  const startLabel = START.toLocaleDateString("en-US", { month: "long", day: "numeric" });

  // Count accrues automatically each day — trust-based, not gated on a tap.
  // The daily tap stays as an optional affirmation (sparkles + "done today").
  const confirmedDays = notStartedYet ? 0 : Math.min(totalDays, daysPassed + 1);
  const progress = Math.min(1, confirmedDays / totalDays);
  const dashOffset = CIRC * (1 - progress);

  function handleTap() {
    if (isCheckedToday || notStartedYet) return;

    // Haptic — 12ms tap (Android only, graceful no-op elsewhere)
    try { navigator.vibrate?.(12); } catch { /* ignore */ }

    const next = [...checkins, todayStr];
    setCheckins(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));

    // Fire spark burst
    setBursting(true);
    setTimeout(() => setBursting(false), 700);

    // Trigger checkmark draw after sparks settle
    setCheckDrawn(false);
    requestAnimationFrame(() => requestAnimationFrame(() => setCheckDrawn(true)));
  }

  return (
    <>
      {/* Keyframes — scoped to this component */}
      <style>{`
        @keyframes nopick-spark {
          0%   { transform: translate(0px, 0px) scale(1.3); opacity: 1; }
          60%  { opacity: 0.9; }
          100% { transform: translate(var(--dx), var(--dy)) scale(0); opacity: 0; }
        }
        @keyframes nopick-ring-pulse {
          0%   { opacity: 0; r: 48; }
          40%  { opacity: 0.35; }
          100% { opacity: 0; r: 62; }
        }
        @keyframes nopick-check-draw {
          from { stroke-dashoffset: ${CHECK_LEN}; }
          to   { stroke-dashoffset: 0; }
        }
        @keyframes nopick-check-pop {
          0%   { transform: scale(0.5); opacity: 0; }
          60%  { transform: scale(1.15); }
          100% { transform: scale(1); opacity: 1; }
        }
      `}</style>

      <Card className="mb-3">
        {/* Header */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-1.5">
            <NoTouchIcon />
            <span className="text-[11px] font-semibold tracking-[0.12em] text-glow-primary uppercase">
              No-pick goal
            </span>
          </div>
          <div className="flex items-center gap-1">
            <SparkleIcon />
            <span className="text-[11px] text-glow-muted">Day {dayNumber}</span>
          </div>
        </div>

        {/* Ring + stats */}
        <div className="flex items-center gap-4">
          {/* Tappable ring */}
          <button
            onClick={handleTap}
            disabled={isCheckedToday || notStartedYet}
            className="relative shrink-0 touch-manipulation select-none"
            aria-label={
              isCheckedToday ? "Already checked in today"
              : notStartedYet ? `Starts ${startLabel}`
              : "Tap to confirm no picking today"
            }
            style={{ WebkitTapHighlightColor: "transparent", width: SZ, height: SZ }}
          >
            {/* Ring SVG */}
            <svg
              width={SZ}
              height={SZ}
              viewBox={`0 0 ${SZ} ${SZ}`}
              style={{
                transform: bursting ? "scale(1.07)" : "scale(1)",
                transition: "transform 0.3s cubic-bezier(0.34,1.56,0.64,1)",
              }}
            >
              {/* Pulse ring — animates outward on burst */}
              {bursting && (
                <circle
                  cx={CX} cy={CX} r={R}
                  fill="none"
                  stroke="#a066a0"
                  strokeWidth="2"
                  style={{ animation: "nopick-ring-pulse 0.55s ease-out forwards" }}
                />
              )}
              {/* Shadow ring */}
              <circle cx={CX} cy={CX} r={R} fill="none" stroke="#f0e8f5" strokeWidth={SW + 2} />
              {/* Track */}
              <circle cx={CX} cy={CX} r={R} fill="none" stroke="#ede0f2" strokeWidth={SW} />
              {/* Progress arc */}
              {progress > 0 && (
                <circle
                  cx={CX} cy={CX} r={R}
                  fill="none"
                  stroke="#a066a0"
                  strokeWidth={SW}
                  strokeLinecap="round"
                  strokeDasharray={CIRC}
                  strokeDashoffset={dashOffset}
                  transform={`rotate(-90 ${CX} ${CX})`}
                  style={{ transition: "stroke-dashoffset 0.9s cubic-bezier(0.4,0,0.2,1)" }}
                />
              )}
              {/* Start dot */}
              <circle cx={CX} cy={CX - R} r={SW / 2 - 0.5} fill="#a066a0" opacity="0.35" />
              {/* Invisible tap target */}
              <circle cx={CX} cy={CX} r={R - SW / 2 - 2} fill="transparent" />
            </svg>

            {/* Spark particles */}
            {bursting && (
              <div className="absolute inset-0 pointer-events-none" style={{ overflow: "visible" }}>
                {SPARKS.map((s, i) => (
                  <div
                    key={i}
                    style={{
                      position: "absolute",
                      left: s.sx - s.size / 2,
                      top: s.sy - s.size / 2,
                      width: s.size,
                      height: s.size,
                      borderRadius: "50%",
                      background: s.color,
                      // @ts-expect-error CSS custom properties
                      "--dx": `${s.dx}px`,
                      "--dy": `${s.dy}px`,
                      animation: `nopick-spark 0.6s cubic-bezier(0.2,0,0.8,1) ${s.delay}ms forwards`,
                    }}
                  />
                ))}
              </div>
            )}

            {/* Center content */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              {isCheckedToday ? (
                <div style={{ animation: "nopick-check-pop 0.4s cubic-bezier(0.34,1.56,0.64,1) forwards" }}>
                  <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden>
                    <path
                      d="M6 14.5L11.5 20L22 9"
                      stroke="#a066a0"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeDasharray={CHECK_LEN}
                      strokeDashoffset={checkDrawn ? 0 : CHECK_LEN}
                      style={{ transition: checkDrawn ? "stroke-dashoffset 0.35s ease-out 0.05s" : "none" }}
                    />
                  </svg>
                  <span className="block text-center text-[9px] font-medium tracking-[0.12em] text-glow-primary uppercase mt-0.5">
                    done today
                  </span>
                </div>
              ) : notStartedYet ? (
                <>
                  <span className="text-[28px] font-bold text-glow-primary leading-none tabular-nums">{daysLeft}</span>
                  <span className="text-[9px] font-medium tracking-[0.15em] text-glow-muted uppercase mt-0.5">days left</span>
                  <span className="text-[8px] text-glow-muted opacity-60 mt-1">starts tmrw</span>
                </>
              ) : (
                <>
                  <span className="text-[28px] font-bold text-glow-primary leading-none tabular-nums">{daysLeft}</span>
                  <span className="text-[9px] font-medium tracking-[0.15em] text-glow-muted uppercase mt-0.5">days left</span>
                  <span className="text-[8px] text-glow-primary opacity-60 mt-1">tap</span>
                </>
              )}
            </div>
          </button>

          {/* Stats */}
          <div className="flex-1 flex flex-col gap-2.5">
            <div>
              <div className="text-[10px] tracking-wide text-glow-muted uppercase mb-0.5">Commitment</div>
              <div className="text-[12px] text-glow-text leading-snug font-medium">
                No picking until<br />{goalLabel}.
              </div>
            </div>
            <div className="h-px bg-glow-border w-full" />
            <div className="flex gap-4">
              <div>
                <div className="text-[10px] text-glow-muted uppercase tracking-wide mb-0.5">Confirmed</div>
                <div className="text-[16px] font-bold text-glow-text leading-none">
                  {confirmedDays}
                  <span className="text-[10px] font-normal text-glow-muted ml-0.5">days</span>
                </div>
              </div>
              <div>
                <div className="text-[10px] text-glow-muted uppercase tracking-wide mb-0.5">Progress</div>
                <div className="text-[16px] font-bold text-glow-primary leading-none">
                  {Math.round(progress * 100)}
                  <span className="text-[10px] font-normal text-glow-muted ml-0.5">%</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </Card>
    </>
  );
}
