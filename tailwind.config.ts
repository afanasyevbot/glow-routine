import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        glow: {
          primary: "#a066a0",
          "primary-light": "#c084a8",
          "primary-bg": "#f5eef8",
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
      fontFamily: {
        sans: ["-apple-system", "BlinkMacSystemFont", "'Segoe UI'", "sans-serif"],
      },
      maxWidth: {
        app: "430px",
      },
      borderRadius: {
        card: "13px",
        sheet: "20px",
      },
    },
  },
  plugins: [],
};

export default config;
