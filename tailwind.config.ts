import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        card: "var(--card)",
        muted: "var(--muted)",
        border: "var(--border)",
        foreground: "var(--foreground)",
        brand: "var(--brand)",
        accent: "var(--accent)",
        "brand-hover": "var(--brand-hover)",
        "brand-active": "var(--brand-active)",
      },
    },
  },
  plugins: [],
};

export default config;
