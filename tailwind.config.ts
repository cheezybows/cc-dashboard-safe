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
        // Base
        "bg-primary": "#0B0B12",
        "bg-surface": "#141420",
        // Accent
        "accent-pink": "#FF2E93",
        "accent-cyan": "#00E5FF",
        // Highlight
        "highlight-green": "#22C55E",
        // Text
        "text-primary": "#FFFFFF",
        "text-secondary": "#94A3B8",
      },
    },
  },
  plugins: [],
};

export default config;
