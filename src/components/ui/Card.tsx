import type { HTMLAttributes } from "react";

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  padding?: "sm" | "md";
}

export function Card({ padding = "md", className = "", children, ...props }: CardProps) {
  const paddings = { sm: "p-3", md: "p-3.5" };
  return (
    <div
      className={`rounded-card border border-glow-border/70 bg-white shadow-card ${paddings[padding]} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
