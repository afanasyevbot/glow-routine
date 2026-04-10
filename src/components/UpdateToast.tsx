"use client";
import { useEffect, useState } from "react";

export function UpdateToast() {
  const [showUpdate, setShowUpdate] = useState(false);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.addEventListener("controllerchange", () => {
        setShowUpdate(true);
      });
    }
  }, []);

  if (!showUpdate) return null;

  return (
    <button
      onClick={() => window.location.reload()}
      className="fixed bottom-24 left-1/2 z-[100] -translate-x-1/2 rounded-xl border border-glow-primary bg-white px-4 py-3 text-sm font-medium text-glow-primary shadow-lg"
    >
      Update available — tap to refresh
    </button>
  );
}
