import Link from "next/link";
import { ArrowRight, MapPin } from "lucide-react";

import { ListingThumbnail } from "@/components/marketplace/listing-thumbnail";
import { styleMeanings } from "@/config/taxonomy";

/**
 * Nigerian dress carries meaning, so every category ships with an explanation
 * of what it signifies and who traditionally wears it. This is the homepage
 * sample; the full text lives on each category page.
 */
export function MeaningSection() {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {styleMeanings.map((style) => (
        <li
          key={style.label}
          className="flex flex-col overflow-hidden rounded-xl border border-border bg-card"
        >
          <div className="flex items-center gap-4 border-b border-border p-4">
            <ListingThumbnail
              label={style.label}
              swatch={style.swatch}
              className="size-16 shrink-0 rounded-lg"
            />
            <div className="min-w-0">
              <h3 className="text-base font-bold">{style.label}</h3>
              <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-muted-foreground">
                <MapPin className="size-3 shrink-0" />
                <span className="truncate">{style.origin}</span>
              </p>
            </div>
          </div>

          <p className="flex-1 p-4 text-sm leading-relaxed text-muted-foreground">
            {style.meaning}
          </p>

          <Link
            href={`/c/${style.slug}`}
            className="inline-flex items-center gap-1 border-t border-border px-4 py-3 text-sm font-semibold text-primary hover:bg-secondary"
          >
            Shop {style.label}
            <ArrowRight className="size-4" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
