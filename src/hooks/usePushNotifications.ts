"use client";
import { useState, useEffect } from "react";
import { subscribeToPush, unsubscribeFromPush, isPushSupported } from "@/lib/notifications";

export function usePushNotifications() {
  const [supported, setSupported] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const ok = isPushSupported();
    setSupported(ok);
    if (ok) {
      navigator.serviceWorker.ready.then((reg) =>
        reg.pushManager.getSubscription().then((sub) => setEnabled(!!sub))
      );
    }
  }, []);

  async function toggle() {
    setLoading(true);
    try {
      if (enabled) {
        await unsubscribeFromPush();
        await fetch("/api/notifications/subscribe", { method: "DELETE" });
        setEnabled(false);
      } else {
        const sub = await subscribeToPush();
        if (sub) {
          await fetch("/api/notifications/subscribe", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(sub),
          });
          setEnabled(true);
        }
      }
    } catch (err) {
      console.error("Push toggle failed:", err);
    } finally {
      setLoading(false);
    }
  }

  return { supported, enabled, loading, toggle };
}
