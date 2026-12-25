import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-outfit)", "system-ui", "sans-serif"],
      },
      colors: {
        obsidian: {
          900: "#0B0F17",
          800: "#111827",
          700: "#1B2436",
        },
        gold: {
          50: "#FBF7EE",
          100: "#F5ECD4",
          200: "#E9D6A5",
          300: "#DCBC70",
          400: "#D1A54B",
          500: "#B8892B",
          600: "#996E1F",
          700: "#785418",
        },
        ivory: "#F6F5F1",
      },
      boxShadow: {
        card: "0 1px 2px rgba(15, 23, 42, 0.04), 0 4px 16px rgba(15, 23, 42, 0.04)",
        elevated: "0 10px 30px -10px rgba(15, 23, 42, 0.14)",
        gold: "0 8px 20px -6px rgba(184, 137, 43, 0.45)",
      },
    },
  },
  plugins: [],
};

export default config;
