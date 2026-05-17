import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
    "./models/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: "#0d9488",
          foreground: "#ffffff",
          muted: "#ccfbf1",
          hover: "#0f766e",
        },
      },
      boxShadow: {
        card: "0 1px 2px rgb(15 23 42 / 6%), 0 8px 24px rgb(15 23 42 / 6%)",
        "card-hover": "0 4px 12px rgb(15 23 42 / 8%), 0 16px 40px rgb(15 23 42 / 8%)",
      },
      keyframes: {
        "tab-content-in": {
          from: { opacity: "0", transform: "translateY(6px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "practice-shimmer": {
          "0%": { transform: "translateX(-100%)" },
          "100%": { transform: "translateX(100%)" },
        },
        "practice-skeleton-pulse": {
          "0%, 100%": { opacity: "0.45" },
          "50%": { opacity: "0.85" },
        },
      },
      animation: {
        "tab-content-in": "tab-content-in 0.28s ease-out forwards",
        "practice-shimmer": "practice-shimmer 1.6s ease-in-out infinite",
        "practice-skeleton-pulse": "practice-skeleton-pulse 1.4s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
