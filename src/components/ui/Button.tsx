import { forwardRef, type ButtonHTMLAttributes } from "react";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "danger";
  size?: "sm" | "md" | "lg";
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = "primary", size = "md", className = "", children, ...props }, ref) => {
    const base = "rounded-xl font-medium font-sans transition-opacity active:opacity-75 disabled:opacity-50";
    const variants = {
      primary: "bg-glow-primary text-white",
      secondary: "bg-[#f5f0f5] text-glow-text",
      danger: "bg-red-500 text-white",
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
