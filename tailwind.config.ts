import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-geist-sans)", "-apple-system", "BlinkMacSystemFont", "system-ui", "sans-serif"],
        mono: ["var(--font-geist-mono)", "ui-monospace", "SFMono-Regular", "monospace"],
        pixel: ["var(--font-geist-pixel-square)", "var(--font-geist-mono)", "ui-monospace", "monospace"],
      },
      colors: {
        obsidian: {
          canvas: "#0B0A0C",
          surface: "#121114",
          hover: "#18161A",
          rail: "#221F20",
          tick: "#3A3536",
        },
        ember: {
          DEFAULT: "#FF4A1C",
          hover: "#E63E12",
          amber: "#FFB56B",
          locked: "#FF521B",
        },
        fintech: {
          canvas: "#FAF8F6",
          card: "#FFFFFF",
          track: "#F1EEEB",
          border: "#E6E0DA",
          ink: "#141211",
        },
      },
    },
  },
  plugins: [],
};

export default config;
