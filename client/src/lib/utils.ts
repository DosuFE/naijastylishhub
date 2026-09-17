import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/** Merges class names and resolves conflicting Tailwind utilities. */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const nairaFormatter = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
  maximumFractionDigits: 0,
});

/** Formats an amount as Naira, e.g. `₦85,000`. */
export function formatNaira(amount: number): string {
  return nairaFormatter.format(amount);
}

export function formatDate(value: string | Date): string {
  return new Intl.DateTimeFormat("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}

export function calculateDiscountPercent(
  basePrice: number,
  discountPrice: number | null,
): number | null {
  if (discountPrice === null || discountPrice >= basePrice || basePrice <= 0) {
    return null;
  }

  return Math.round(((basePrice - discountPrice) / basePrice) * 100);
}
