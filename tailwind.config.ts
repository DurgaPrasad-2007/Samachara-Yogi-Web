import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        surface: {
          DEFAULT: "var(--surface)",
          warm: "var(--surface-warm)",
        },
        paper: {
          DEFAULT: "var(--background)",
          warm: "var(--background-warm)",
        },
        ink: {
          DEFAULT: "var(--text-primary)",
          primary: "var(--text-primary)",
          secondary: "var(--text-secondary)",
          muted: "var(--text-muted)",
          heading: "var(--heading)",
        },
        // Warm editorial palette
        warm: {
          50: "var(--warm-50)",
          100: "var(--warm-100)",
          200: "var(--warm-200)",
          300: "var(--warm-300)",
          400: "var(--warm-400)",
          500: "var(--warm-500)",
          600: "var(--warm-600)",
          700: "var(--warm-700)",
          800: "var(--warm-800)",
          900: "var(--warm-900)",
        },
        // Brand accents
        brand: {
          red: "var(--accent-red)",
          "red-hover": "var(--accent-red-hover)",
          gold: "var(--accent-gold)",
          orange: "var(--accent-orange)",
          "orange-light": "var(--accent-orange-light)",
          blue: "var(--accent-blue)",
          "blue-light": "var(--accent-blue-light)",
        },
      },
      fontFamily: {
        serif: ["Crimson Pro", "Noto Sans Telugu", "Georgia", "Times New Roman", "serif"],
        sans: ["Inter", "Noto Sans Telugu", "system-ui", "sans-serif"],
        telugu: ["Noto Sans Telugu", "sans-serif"],
      },
      boxShadow: {
        warm: "var(--shadow-md)",
        "warm-lg": "var(--shadow-lg)",
        "warm-xl": "var(--shadow-xl)",
      },
      borderRadius: {
        "warm-sm": "var(--radius-sm)",
        "warm-md": "var(--radius-md)",
        "warm-lg": "var(--radius-lg)",
        "warm-xl": "var(--radius-xl)",
        "warm-2xl": "var(--radius-2xl)",
      },
      spacing: {
        "18": "4.5rem",
        "22": "5.5rem",
      },
    },
  },
  plugins: [],
};
export default config;


