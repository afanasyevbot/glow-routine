import type { LucideIcon } from "lucide-react";
import { Button } from "./Button";

interface EmptyStateProps {
  icon: LucideIcon;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({ icon: Icon, message, actionLabel, onAction }: EmptyStateProps) {
  return (
    <div className="flex animate-float-in flex-col items-center py-12 text-center">
      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-glow-gradient-soft shadow-soft ring-1 ring-glow-border">
        <Icon size={28} strokeWidth={1.5} className="text-glow-primary" aria-hidden />
      </div>
      <p className="mb-4 max-w-[16rem] text-[15px] leading-relaxed text-glow-muted">{message}</p>
      {actionLabel && onAction && <Button onClick={onAction}>{actionLabel}</Button>}
    </div>
  );
}
