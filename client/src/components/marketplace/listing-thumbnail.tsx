import { cn } from "@/lib/utils";

/**
 * Deterministic placeholder tile used until listings carry real photography.
 *
 * The gradient is picked from the brand ramp by index, so a given listing
 * always renders the same tile and the grid still reads as varied.
 */
const gradients = [
  "from-brand-200 to-brand-400",
  "from-brand-300 to-brand-600",
  "from-brand-100 to-brand-300",
  "from-brand-400 to-brand-700",
  "from-brand-200 to-brand-500",
  "from-brand-500 to-brand-800",
  "from-brand-100 to-brand-400",
  "from-brand-300 to-brand-500",
  "from-brand-600 to-brand-900",
  "from-brand-200 to-brand-600",
  "from-brand-400 to-brand-600",
];

export function ListingThumbnail({
  label,
  swatch,
  className,
}: {
  label: string;
  swatch: number;
  className?: string;
}) {
  return (
    <div
      role="img"
      aria-label={`${label} listing photo placeholder`}
      className={cn(
        "relative grid place-items-center overflow-hidden bg-gradient-to-br",
        gradients[swatch % gradients.length],
        className,
      )}
    >
      <span className="font-display text-xs font-semibold tracking-wide text-white/90 uppercase drop-shadow-sm">
        {label}
      </span>
    </div>
  );
}
