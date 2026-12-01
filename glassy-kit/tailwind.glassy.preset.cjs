/** Preset Tailwind v3 — Glassy + shadcn/ui.
 *  tailwind.config.ts : presets: [require("./tailwind.glassy.preset.cjs")]  (ou import ESM) */
const hsl = (v) => `hsl(var(--${v}) / <alpha-value>)`;
module.exports = {
  darkMode: ["class"],
  theme: {
    extend: {
      colors: {
        border: hsl("border"), input: hsl("input"), ring: hsl("ring"), background: hsl("background"), foreground: hsl("foreground"),
        primary: { DEFAULT: hsl("primary"), foreground: hsl("primary-foreground") },
        secondary: { DEFAULT: hsl("secondary"), foreground: hsl("secondary-foreground") },
        destructive: { DEFAULT: hsl("destructive"), foreground: hsl("destructive-foreground") },
        muted: { DEFAULT: hsl("muted"), foreground: hsl("muted-foreground") },
        accent: { DEFAULT: hsl("accent"), foreground: hsl("accent-foreground") },
        popover: { DEFAULT: hsl("popover"), foreground: hsl("popover-foreground") },
        card: { DEFAULT: hsl("card"), foreground: hsl("card-foreground") },
        chart: { 1: hsl("chart-1"), 2: hsl("chart-2"), 3: hsl("chart-3"), 4: hsl("chart-4"), 5: hsl("chart-5") },
        glass: { DEFAULT: "var(--g-glass)", solid: "var(--g-glass-solid)", border: "var(--g-border)" },
        good: "var(--g-good)", bad: "var(--g-bad)",
      },
      borderRadius: { lg: "var(--radius)", md: "calc(var(--radius) - 2px)", sm: "calc(var(--radius) - 4px)", card: "var(--g-r-card)", panel: "var(--g-r-panel)", ctl: "var(--g-r-ctl)" },
      boxShadow: { glass: "var(--g-shadow)" },
      backdropBlur: { glass: "var(--g-blur)" },
      fontFamily: { sans: ["var(--g-font-body)"], display: ["var(--g-font-display)"] },
    },
  },
};
