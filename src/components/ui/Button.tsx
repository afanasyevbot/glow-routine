import { forwardRef, type ButtonHTMLAttributes } from "react";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "danger";
  size?: "sm" | "md" | "lg";
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = "primary", size = "md", className = "", children, ...props }, ref) => {
    const base = "rounded-xl font-semibold font-sans transition-all duration-150 active:scale-[0.97] active:opacity-90 disabled:opacity-50 disabled:active:scale-100";
    const variants = {
      primary: "bg-glow-gradient text-white shadow-glow",
      secondary: "bg-glow-primary-bg text-glow-primary border border-glow-border",
      danger: "bg-red-500 text-white shadow-soft",
    };
    const sizes = {
      sm: "px-4 py-2 text-sm",
      md: "px-6 py-3.5 text-[15px]",
      lg: "px-8 py-4 text-base",
    };

    return (
      <button
        ref={ref}
        className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}
        {...props}
      >
        {children}
      </button>
    );
  }
);
Button.displayName = "Button";
