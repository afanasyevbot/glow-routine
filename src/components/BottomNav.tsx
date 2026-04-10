"use client";
import { usePathname, useRouter } from "next/navigation";

const NAV_ITEMS = [
  { path: "/", icon: "🏠", label: "Home" },
  { path: "/routine", icon: "✅", label: "Routine" },
  { path: "/journal", icon: "📸", label: "Journal" },
  { path: "/streaks", icon: "🔥", label: "Streaks" },
  { path: "/profile", icon: "👤", label: "Profile" },
] as const;

export function BottomNav() {
  const pathname = usePathname();
  const router = useRouter();

  if (pathname.startsWith("/login") || pathname.startsWith("/signup") || pathname.startsWith("/onboarding")) {
    return null;
  }

  return (
    <nav
      className="flex shrink-0 justify-around border-t border-glow-border-strong bg-white pb-[calc(8px+env(safe-area-inset-bottom,0px))] pt-2"
      aria-label="Main navigation"
    >
      {NAV_ITEMS.map((item) => {
        const isActive = item.path === "/"
          ? pathname === "/"
          : pathname.startsWith(item.path);

        return (
          <button
            key={item.path}
            onClick={() => router.push(item.path)}
            className="flex flex-col items-center gap-1 border-none bg-none px-2.5 py-1 active:opacity-60"
            aria-current={isActive ? "page" : undefined}
            aria-label={item.label}
          >
            <span className="text-[22px]">{item.icon}</span>
            <span className={`text-[11px] font-medium ${isActive ? "text-glow-primary" : "text-glow-muted"}`}>
              {item.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
}
