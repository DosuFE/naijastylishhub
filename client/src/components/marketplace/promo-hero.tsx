import Link from "next/link";
import { ArrowRight, Scissors, Store, Truck } from "lucide-react";

/**
 * Compact hero: one promotional panel plus two entry tiles — one for buyers,
 * one for designers. Deliberately short so the first row of real listings
 * stays close to the fold.
 */
export function PromoHero() {
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <div className="bg-brand-gradient relative overflow-hidden rounded-2xl p-8 text-white lg:col-span-2 lg:p-10">
        {/* Decorative wash; hidden from assistive tech. */}
        <div
          aria-hidden
          className="pointer-events-none absolute -top-16 -right-16 size-64 rounded-full bg-white/10 blur-2xl"
        />

        <div className="relative max-w-xl">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur-sm">
            <Scissors className="size-3.5" />
            Verified Nigerian designers
          </span>

          <h1 className="mt-4 font-display text-3xl leading-tight font-bold sm:text-4xl lg:text-5xl">
            Nigerian fashion, and the story behind it
          </h1>

          <p className="mt-3 text-sm text-white/85 sm:text-base">
            Agbada, lace, Aso-Ebi, adire, bridal and modern African ready-to-wear
            from designers and brands across all 36 states. Every style comes with
            what it means and who traditionally wears it.
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/categories"
              className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-brand-700 transition-colors hover:bg-brand-50"
            >
              Start shopping
              <ArrowRight className="size-4" />
            </Link>
            <Link
              href="/brands"
              className="inline-flex items-center rounded-lg border border-white/40 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/10"
            >
              Browse brands
            </Link>
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
        <article className="flex flex-col justify-between rounded-2xl border border-border bg-card p-6">
          <div>
            <span className="grid size-10 place-items-center rounded-lg bg-success-soft text-success">
              <Truck className="size-5" />
            </span>
            <h2 className="mt-3 text-lg font-bold">Made to your measurements</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Send your measurements at checkout for bespoke pieces, with tracked
              delivery nationwide.
            </p>
          </div>
          <Link
            href="/how-it-works"
            className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline"
          >
            How ordering works
            <ArrowRight className="size-4" />
          </Link>
        </article>

        <article className="flex flex-col justify-between rounded-2xl border border-brand-200 bg-secondary p-6">
          <div>
            <span className="grid size-10 place-items-center rounded-lg bg-card text-primary">
              <Store className="size-5" />
            </span>
            <h2 className="mt-3 text-lg font-bold text-secondary-foreground">
              Rent your store space
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Designers take a space from ₦5,000 a month, then list and sell to
              buyers nationwide.
            </p>
          </div>
          <Link
            href="/sell"
            className="mt-4 inline-flex w-fit items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover"
          >
            See plans
            <ArrowRight className="size-4" />
          </Link>
        </article>
      </div>
    </div>
  );
}
