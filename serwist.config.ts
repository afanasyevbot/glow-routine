import { defaultCache } from "@serwist/next/worker";
import type { PrecacheEntry, SerwistGlobalConfig } from "serwist";
import { Serwist } from "serwist";

declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    registration: any;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    clients: any;
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
declare const self: WorkerGlobalScope & typeof globalThis;

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: true,
  runtimeCaching: defaultCache,
});

serwist.addEventListeners();

// Push notification handler
// eslint-disable-next-line @typescript-eslint/no-explicit-any
self.addEventListener("push", (event: any) => {
  const data = event.data?.json() ?? {};
  const options = {
    body: data.message || "Time for your routine!",
    icon: "/icon-192x192.png",
    badge: "/icon-192x192.png",
    tag: data.tag || "glow-reminder",
    requireInteraction: false,
  };
  event.waitUntil(
    self.registration.showNotification(data.title || "GLOW Routine", options),
  );
});

// Open app on notification click
// eslint-disable-next-line @typescript-eslint/no-explicit-any
self.addEventListener("notificationclick", (event: any) => {
  event.notification.close();
  event.waitUntil(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    self.clients.matchAll({ type: "window" }).then((clients: any[]) => {
      for (const client of clients) {
        if ("focus" in client) return client.focus();
      }
      return self.clients.openWindow("/routine");
    }),
  );
});
