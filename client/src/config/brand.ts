/**
 * The brand palette in TypeScript.
 *
 * `globals.css` is what the UI actually renders from — this file exists for
 * the places CSS variables cannot reach: Open Graph images, `theme-color`
 * meta tags, chart series, email templates and the style guide page.
 * Keep the two in sync.
 */

/** Naija Violet. Tailwind's violet-600, and the single source of brand identity. */
export const BRAND_COLOR = "#7C3AED" as const;

export const brandRamp = {
  50: "#F5F3FF",
  100: "#EDE9FE",
  200: "#DDD6FE",
  300: "#C4B5FD",
  400: "#A78BFA",
  500: "#8B5CF6",
  600: "#7C3AED",
  700: "#6D28D9",
  800: "#5B21B6",
  900: "#4C1D95",
  950: "#2E1065",
} as const;

export const brandColors = {
  primary: brandRamp[600],
  primaryDark: brandRamp[800],
  accent: brandRamp[500],
  highlight: "#A855F7",
  softAccent: brandRamp[200],
  light: brandRamp[50],
  background: "#FAF5FF",
  ink: "#1E1B4B",
  white: "#FFFFFF",
} as const;

export const statusColors = {
  /** Green of the Nigerian flag. */
  success: "#008751",
  warning: "#D97706",
  destructive: "#DC2626",
  info: "#2563EB",
} as const;

/** Ordered swatches rendered by the design-system page. */
export const brandScale = [
  { token: "brand-50", hex: brandRamp[50], role: "Page tint" },
  { token: "brand-100", hex: brandRamp[100], role: "Subtle fill" },
  { token: "brand-200", hex: brandRamp[200], role: "Soft accent, borders" },
  { token: "brand-300", hex: brandRamp[300], role: "Disabled brand" },
  { token: "brand-400", hex: brandRamp[400], role: "Hover on dark" },
  { token: "brand-500", hex: brandRamp[500], role: "Focus ring, dark primary" },
  { token: "brand-600", hex: brandRamp[600], role: "Primary — the brand" },
  { token: "brand-700", hex: brandRamp[700], role: "Primary hover" },
  { token: "brand-800", hex: brandRamp[800], role: "Primary pressed" },
  { token: "brand-900", hex: brandRamp[900], role: "Headings on tint" },
  { token: "brand-950", hex: brandRamp[950], role: "Maximum contrast" },
] as const;

export type BrandRampStep = keyof typeof brandRamp;
