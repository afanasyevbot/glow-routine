import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        glow: {
          primary: "#a066a0",
          "primary-light": "#c084a8",
          "primary-dark": "#7e4a86",
          "primary-bg": "#f5eef8",
          accent: "#e89ac0",
          bg: "#faf8f6",
          success: "#eaf3de",
          "success-text": "#2d6a2d",
          border: "rgba(60,60,67,0.08)",
          "border-strong": "rgba(60,60,67,0.15)",
          muted: "#8e8e93",
          text: "#1c1c1e",
        },
        cat: {
          cleanser: "#e6f1fb",
          toner: "#e1f5ee",
          serum: "#eeedfe",
          treatment: "#eaf3de",
          moisturizer: "#faeeda",
          spf: "#fbeaf0",
          vitamin: "#f5eef8",
          other: "#f5f0f5",
        },
      },
      backgroundImage: {
        "glow-gradient": "linear-gradient(135deg, #a066a0 0%, #c97ab0 100%)",
        "glow-gradient-soft": "linear-gradient(135deg, #f7eff8 0%, #fbeef4 100%)",
        "glow-sheen": "linear-gradient(180deg, rgba(255,255,255,0.7) 0%, rgba(255,255,255,0) 100%)",
      },
      fontFamily: {
        sans: ["var(--font-sans)", "-apple-system", "BlinkMacSystemFont", "'Segoe UI'", "sans-serif"],
        display: ["var(--font-display)", "Georgia", "'Times New Roman'", "serif"],
      },
      maxWidth: {
        app: "430px",
      },
      borderRadius: {
        card: "16px",
        sheet: "24px",
      },
      boxShadow: {
        soft: "0 1px 2px rgba(60,40,70,0.04), 0 4px 12px rgba(60,40,70,0.05)",
        card: "0 1px 3px rgba(60,40,70,0.05), 0 8px 24px rgba(60,40,70,0.06)",
        lift: "0 4px 10px rgba(120,70,130,0.12), 0 12px 32px rgba(120,70,130,0.14)",
        nav: "0 -1px 12px rgba(60,40,70,0.06)",
        glow: "0 6px 20px rgba(160,102,160,0.30)",
      },
      keyframes: {
        shimmer: {
          "0%": { backgroundPosition: "-400px 0" },
          "100%": { backgroundPosition: "400px 0" },
        },
        "float-in": {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        shimmer: "shimmer 1.4s linear infinite",
        "float-in": "float-in 0.4s ease-out both",
      },
    },
  },
  plugins: [],
};

export default config;
