"use client";
import { useEffect, useState } from "react";

interface ToastProps {
  message: string;
  type?: "success" | "error" | "info";
  duration?: number;
  onDismiss: () => void;
}

export function Toast({ message, type = "info", duration = 3000, onDismiss }: ToastProps) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setVisible(false);
      setTimeout(onDismiss, 200);
    }, duration);
    return () => clearTimeout(timer);
  }, [duration, onDismiss]);

  const colors = {
    success: "bg-glow-success text-glow-success-text",
    error: "bg-red-50 text-red-600",
    info: "bg-white text-glow-text",
  };

  return (
    <div
      className={`fixed bottom-24 left-1/2 z-[100] -translate-x-1/2 rounded-xl border border-glow-border px-4 py-3 text-sm font-medium shadow-lg transition-opacity duration-200 ${colors[type]} ${visible ? "opacity-100" : "opacity-0"}`}
      role="status"
      aria-live="polite"
    >
      {message}
    </div>
  );
}
