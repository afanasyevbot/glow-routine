import type { Metadata, Viewport } from "next";
import "./globals.css";
import { BottomNav } from "@/components/BottomNav";
import { PersistentAffirmation } from "@/components/PersistentAffirmation";
import { AnalyticsInit } from "@/components/AnalyticsInit";
import { UpdateToast } from "@/components/UpdateToast";

export const metadata: Metadata = {
  title: "Glow Routine",
  description: "Your daily skincare & supplement tracker",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Glow Routine",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: "#a066a0",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-glow-bg font-sans antialiased">
        <AnalyticsInit />
        <UpdateToast />
        <div className="mx-auto flex h-dvh max-w-app flex-col">
          <main className="flex flex-1 flex-col overflow-hidden">
            <PersistentAffirmation />
            {children}
          </main>
          <BottomNav />
        </div>
      </body>
    </html>
  );
}
