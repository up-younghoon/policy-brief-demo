import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          "Pretendard",
          "-apple-system",
          "BlinkMacSystemFont",
          "system-ui",
          "Roboto",
          "Helvetica Neue",
          "Segoe UI",
          "Apple SD Gothic Neo",
          "Noto Sans KR",
          "sans-serif",
        ],
      },
      colors: {
        // Upstage brand
        upstage: {
          50: "#f4f1ff",
          100: "#ebe5ff",
          200: "#d8ceff",
          300: "#bda7ff",
          400: "#9d78ff",
          500: "#8157ff", // primary
          600: "#6b3df0",
          700: "#5a2dd1",
          800: "#4925a8",
          900: "#3b2186",
          950: "#221154",
        },
        // 정부 보고서 톤
        navy: {
          50: "#f3f5f9",
          100: "#e3e8f1",
          200: "#c0cadd",
          300: "#94a4c2",
          400: "#6c80a4",
          500: "#4f648b",
          600: "#3e5072",
          700: "#33425d",
          800: "#1f2a40",
          900: "#1a2138",
          950: "#0e1326",
        },
      },
      keyframes: {
        "fade-in": {
          "0%": { opacity: "0", transform: "translateY(4px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "pulse-soft": {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.4" },
        },
      },
      animation: {
        "fade-in": "fade-in 0.3s ease-out",
        "pulse-soft": "pulse-soft 1.4s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
