"use client";
import { usePathname, useRouter } from "next/navigation";

function HomeIcon({ active }: { active: boolean }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={active ? "#a066a0" : "#8e8e93"} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 9.5L12 3l9 6.5V20a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9.5z" />
    </svg>
  );
}

const NAV_ITEMS = [
  { path: "/", icon: null, label: "Home" },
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
            {item.icon === null ? (
              <HomeIcon active={isActive} />
            ) : (
              <span className="text-[22px]">{item.icon}</span>
            )}
            <span className={`text-[11px] font-medium ${isActive ? "text-glow-primary" : "text-glow-muted"}`}>
              {item.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
}
