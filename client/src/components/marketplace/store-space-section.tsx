import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";

import { storePlans } from "@/config/store-plans";
import { cn, formatNaira } from "@/lib/utils";

/**
 * Sellers rent space before they can publish, the way a trader takes a stall
 * in a physical market. Rent rises as commission falls, so a brand doing
 * volume is not charged twice for the same success.
 */
export function StoreSpaceSection() {
  return (
    <div className="rounded-2xl border border-border bg-card p-6 sm:p-8 lg:p-10">
      <div className="max-w-2xl">
        <p className="text-xs font-semibold tracking-widest text-primary uppercase">
          For designers and brands
        </p>
        <h2 className="mt-3 font-display text-2xl leading-tight font-bold sm:text-3xl">
          Take your space in the market
        </h2>
        <p className="mt-3 text-sm text-muted-foreground sm:text-base">
          Just as a trader takes a stall before laying out their goods, designers
          rent space here before they publish. It keeps the catalogue curated and
          every storefront accountable. Pick a size, pay for the term, and your
          listings go live — the bigger the space, the lower the commission.
        </p>
      </div>

      <ul className="mt-8 grid gap-4 lg:grid-cols-3">
        {storePlans.map((plan) => (
          <li
            key={plan.slug}
            className={cn(
              "relative flex flex-col rounded-xl border p-6",
              plan.isMostPopular
                ? "border-primary bg-secondary shadow-brand"
                : "border-border bg-background",
            )}
          >
            {plan.isMostPopular && (
              <span className="absolute -top-3 left-6 rounded-full bg-primary px-3 py-1 text-[11px] font-bold text-primary-foreground">
                Most popular
              </span>
            )}

            <h3 className="font-display text-xl font-bold">{plan.name}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{plan.tagline}</p>

            <p className="mt-5 flex items-baseline gap-1">
              <span className="font-display text-3xl font-bold">
                {formatNaira(plan.priceMonthly)}
              </span>
              <span className="text-sm text-muted-foreground">/month</span>
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              or {formatNaira(plan.priceYearly)} yearly · {plan.commissionRate}%
              commission per sale
            </p>

            <ul className="mt-5 flex-1 space-y-2 border-t border-border pt-5">
              {plan.highlights.map((highlight) => (
                <li key={highlight} className="flex gap-2 text-sm">
                  <Check className="mt-0.5 size-4 shrink-0 text-success" />
                  <span className="text-muted-foreground">{highlight}</span>
                </li>
              ))}
            </ul>

            <Link
              href={`/sell/plans/${plan.slug}`}
              className={cn(
                "mt-6 inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors",
                plan.isMostPopular
                  ? "bg-primary text-primary-foreground hover:bg-primary-hover"
                  : "border border-border text-foreground hover:border-brand-300 hover:text-primary",
              )}
            >
              Rent {plan.name.toLowerCase()} space
              <ArrowRight className="size-4" />
            </Link>
          </li>
        ))}
      </ul>

      <p className="mt-6 text-xs text-muted-foreground">
        All plans are billed in Naira and can be cancelled before renewal. Your
        listings are hidden rather than deleted if a term lapses, so nothing is
        lost when you come back.
      </p>
    </div>
  );
}
