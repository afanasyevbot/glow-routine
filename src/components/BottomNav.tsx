"use client";
import { usePathname, useRouter } from "next/navigation";

const S = { w: "24", h: "24", vb: "0 0 24 24", sw: "2", lc: "round" as const, lj: "round" as const };

function NavIcon({ id, active }: { id: string; active: boolean }) {
  const c = active ? "#a066a0" : "#8e8e93";
  const props = { width: S.w, height: S.h, viewBox: S.vb, fill: "none", stroke: c, strokeWidth: S.sw, strokeLinecap: S.lc, strokeLinejoin: S.lj };

  switch (id) {
    case "home":
      return (
        <svg {...props}>
          <path d="M3 9.5L12 3l9 6.5V20a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9.5z" />
        </svg>
      );
    case "routine":
      return (
        <svg {...props}>
          <path d="M9 11l3 3 5-5" />
          <rect x="3" y="3" width="18" height="18" rx="3" />
        </svg>
      );
    case "journal":
      return (
        <svg {...props}>
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <circle cx="8.5" cy="8.5" r="1.5" />
          <path d="M21 15l-5-5L5 21" />
        </svg>
      );
    case "chat":
      return (
        <svg {...props}>
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
      );
    case "streaks":
      return (
        <svg {...props}>
          <path d="M12 2c.5 3.5 4 6 4 10a6 6 0 1 1-8.5-5.5C8 8 10 6 12 2z" />
        </svg>
      );
    case "profile":
      return (
        <svg {...props}>
          <circle cx="12" cy="8" r="4" />
          <path d="M20 21a8 8 0 1 0-16 0" />
        </svg>
      );
    default:
      return null;
  }
}

const NAV_ITEMS = [
  { path: "/", id: "home", label: "Home" },
  { path: "/routine", id: "routine", label: "Routine" },
  { path: "/journal", id: "journal", label: "Journal" },
  { path: "/chat", id: "chat", label: "Advisor" },
  { path: "/streaks", id: "streaks", label: "Streaks" },
  { path: "/profile", id: "profile", label: "Profile" },
] as const;

export function BottomNav() {
  const pathname = usePathname();
  const router = useRouter();

  if (pathname.startsWith("/login") || pathname.startsWith("/signup") || pathname.startsWith("/onboarding")) {
    return null;
  }

  return (
    <nav
      className="glass flex shrink-0 justify-around border-t border-glow-border shadow-nav pb-[calc(20px+env(safe-area-inset-bottom,0px))] pt-3"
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
            className="group relative flex min-w-[52px] flex-col items-center justify-center gap-1 border-none bg-none px-3 py-1.5 transition-transform duration-150 active:scale-90"
            aria-current={isActive ? "page" : undefined}
            aria-label={item.label}
          >
            <span
              className={`flex h-9 w-12 items-center justify-center rounded-full transition-all duration-300 ease-out ${
                isActive ? "scale-100 bg-glow-primary-bg" : "scale-95 bg-transparent"
              }`}
            >
              <NavIcon id={item.id} active={isActive} />
            </span>
            <span
              className={`text-[10px] font-medium transition-colors duration-200 ${
                isActive ? "text-glow-primary" : "text-glow-muted"
              }`}
            >
              {item.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
}
