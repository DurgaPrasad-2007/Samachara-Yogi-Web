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
        // Logo color scheme: Red, Blue, Gold/Yellow
        brand: {
          red: "#DC2626",      // Red from logo banner
          blue: "#2563EB",      // Blue from logo banner
          gold: "#F59E0B",      // Gold/Yellow from logo accents
          yellow: "#FCD34D",   // Yellow sun
        },
      },
      backgroundImage: {
        'gradient-brand': 'linear-gradient(to right, #DC2626, #2563EB, #F59E0B)',
        'gradient-brand-red-blue': 'linear-gradient(to right, #DC2626, #2563EB)',
        'gradient-brand-gold': 'linear-gradient(to right, #F59E0B, #FCD34D)',
      },
    },
  },
  plugins: [],
};
export default config;


