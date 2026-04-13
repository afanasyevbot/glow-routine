"use client";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

interface Particle {
  id: number;
  x: number;
  y: number;
  tx: number;
  ty: number;
  size: number;
  delay: number;
  duration: number;
  color: string;
  type: "circle" | "star";
}

const COLORS = [
  "#a066a0", "#c88ec8", "#f0c6f0", "#ffd700",
  "#fff2a0", "#ffffff", "#e8b4e8", "#b088d0",
  "#ffb6c1", "#dda0dd",
];

function rand(min: number, max: number) {
  return Math.random() * (max - min) + min;
}

export function FullScreenSparkle({ active, onDone }: { active: boolean; onDone?: () => void }) {
  const [particles, setParticles] = useState<Particle[]>([]);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!active) {
      setParticles([]);
      return;
    }

    const count = 50;
    const w = window.innerWidth;
    const h = window.innerHeight;

    const newParticles: Particle[] = Array.from({ length: count }, (_, i) => ({
      id: i,
      // Start from random positions near center-ish area
      x: rand(w * 0.15, w * 0.85),
      y: rand(h * 0.1, h * 0.7),
      // Drift outward
      tx: rand(-60, 60),
      ty: rand(-80, 30),
      size: rand(4, 12),
      delay: rand(0, 400),
      duration: rand(600, 1200),
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      type: Math.random() > 0.4 ? "circle" : "star",
    }));

    setParticles(newParticles);

    const timer = setTimeout(() => {
      setParticles([]);
      onDone?.();
    }, 1800);

    return () => clearTimeout(timer);
  }, [active, onDone]);

  if (!mounted || particles.length === 0) return null;

  return createPortal(
    <div
      className="pointer-events-none"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        overflow: "hidden",
      }}
    >
      {particles.map((p) => (
        <span
          key={p.id}
          style={{
            position: "absolute",
            left: p.x,
            top: p.y,
            width: p.size,
            height: p.size,
            backgroundColor: p.type === "circle" ? p.color : "transparent",
            borderRadius: p.type === "circle" ? "50%" : undefined,
            boxShadow: p.type === "circle" ? `0 0 ${p.size + 2}px ${p.color}` : undefined,
            // 4-point star via clip-path
            clipPath: p.type === "star"
              ? "polygon(50% 0%, 61% 35%, 100% 50%, 61% 65%, 50% 100%, 39% 65%, 0% 50%, 39% 35%)"
              : undefined,
            background: p.type === "star" ? p.color : undefined,
            animation: `sparkle-pop ${p.duration}ms ${p.delay}ms ease-out forwards`,
            ["--spark-tx" as string]: `${p.tx}px`,
            ["--spark-ty" as string]: `${p.ty}px`,
            transform: "translate(-50%, -50%) scale(0)",
          }}
        />
      ))}
    </div>,
    document.body
  );
}
