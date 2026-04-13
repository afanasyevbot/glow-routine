"use client";
import { usePathname } from "next/navigation";
import { AffirmationCard } from "@/components/AffirmationCard";

const HIDDEN_PATHS = ["/login", "/signup", "/onboarding", "/privacy"];

export function PersistentAffirmation() {
  const pathname = usePathname();
  if (HIDDEN_PATHS.some((p) => pathname.startsWith(p))) return null;

  return (
    <div className="shrink-0 px-3.5 pt-3 pb-1">
      <AffirmationCard />
    </div>
  );
}
