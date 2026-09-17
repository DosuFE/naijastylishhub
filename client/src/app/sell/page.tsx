import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Banknote,
  BadgeCheck,
  LayoutGrid,
  Store,
  UploadCloud,
} from "lucide-react";

import { StoreSpaceSection } from "@/components/marketplace/store-space-section";
import { storePlans } from "@/config/store-plans";
import { formatNaira } from "@/lib/utils";
import { buildPageMetadata } from "@/lib/seo/metadata";

export const metadata: Metadata = buildPageMetadata({
  title: "Sell with us",
  description:
    "Rent space on NaijaStyleHub and sell to buyers nationwide. Pick a stall, shop or showroom, publish your collection, and get paid after delivery.",
  canonicalPath: "/sell",
});

const steps = [
  {
    icon: Store,
    title: "Rent your space",
    body: "Choose a stall, shop or showroom depending on how much you intend to list. You pay for the term up front, exactly as you would for a space in a physical market.",
  },
  {
    icon: BadgeCheck,
    title: "Get your store verified",
    body: "Submit your business details, a bank account in your name and photographs of your work. Verification protects buyers and unlocks the badge on your storefront.",
  },
  {
    icon: UploadCloud,
    title: "Publish your collection",
    body: "Upload pieces with sizes, fabric, lead time and whether they are ready-to-wear, made-to-order or bespoke. Your listings go live immediately.",
  },
  {
    icon: Banknote,
    title: "Sell and get paid",
    body: "We hold the buyer's payment until delivery is confirmed, deduct commission, and pay the balance into your Nigerian bank account.",
  },
];

const entryPlan = storePlans[0];

export default function SellPage() {
  return (
    <div className="mx-auto max-w-[1400px] space-y-12 px-4 py-6 sm:px-6 sm:py-8">
      <section className="bg-brand-gradient relative overflow-hidden rounded-2xl p-8 text-white sm:p-12">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-20 -right-20 size-72 rounded-full bg-white/10 blur-3xl"
        />

        <div className="relative max-w-2xl">
          <p className="text-xs font-semibold tracking-widest text-white/70 uppercase">
            For designers and brands
          </p>
          <h1 className="mt-3 font-display text-3xl leading-tight font-bold sm:text-5xl">
            Take a space. Sell your market.
          </h1>
          <p className="mt-4 text-sm text-white/85 sm:text-base">
            NaijaStyleHub works the way a Nigerian market works. A trader takes a
            stall before laying out their goods — here you rent space before you
            publish. It keeps the catalogue curated, every storefront
            accountable, and your listings in front of buyers who came to buy.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="#plans"
              className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-brand-700 transition-colors hover:bg-brand-50"
            >
              See the plans
              <ArrowRight className="size-4" />
            </Link>
            <Link
              href="/register?intent=sell"
              className="inline-flex items-center rounded-lg border border-white/40 px-5 py-2.5 text-sm font-semibold transition-colors hover:bg-white/10"
            >
              Create a seller account
            </Link>
          </div>

          <dl className="mt-10 grid max-w-lg grid-cols-3 gap-4 border-t border-white/20 pt-6">
            <div>
              <dt className="text-xs text-white/70">From</dt>
              <dd className="font-display text-2xl font-bold">
                {formatNaira(entryPlan.priceMonthly)}
              </dd>
              <dd className="text-xs text-white/70">per month</dd>
            </div>
            <div>
              <dt className="text-xs text-white/70">Commission</dt>
              <dd className="font-display text-2xl font-bold">5–12%</dd>
              <dd className="text-xs text-white/70">falls as rent rises</dd>
            </div>
            <div>
              <dt className="text-xs text-white/70">Payout</dt>
              <dd className="font-display text-2xl font-bold">48 hrs</dd>
              <dd className="text-xs text-white/70">after delivery</dd>
            </div>
          </dl>
        </div>
      </section>

      <section aria-labelledby="how-heading">
        <h2 id="how-heading" className="text-xl font-bold sm:text-2xl">
          How selling here works
        </h2>
        <ol className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((step, index) => (
            <li
              key={step.title}
              className="flex flex-col rounded-xl border border-border bg-card p-5"
            >
              <span className="grid size-11 place-items-center rounded-xl bg-secondary text-primary">
                <step.icon className="size-5" />
              </span>
              <h3 className="mt-4 text-base font-semibold">
                <span className="text-muted-foreground">{index + 1}. </span>
                {step.title}
              </h3>
              <p className="mt-1.5 text-sm text-muted-foreground">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="plans" aria-labelledby="plans-heading" className="scroll-mt-40">
        <h2 id="plans-heading" className="sr-only">
          Store space plans
        </h2>
        <StoreSpaceSection />
      </section>

      <section
        aria-labelledby="commission-heading"
        className="rounded-2xl border border-border bg-card p-6 sm:p-8"
      >
        <div className="flex items-start gap-4">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-secondary text-primary">
            <LayoutGrid className="size-5" />
          </span>
          <div>
            <h2 id="commission-heading" className="text-xl font-bold">
              Why rent, and commission too?
            </h2>
            <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
              Rent covers your place in the market — the storefront, the listing
              slots, the featured positions. Commission covers the sale itself:
              payment processing, buyer protection, dispute handling and the
              guarantee that money is held until delivery is confirmed. Because
              the two cover different things, a larger space buys a lower
              commission, so brands doing real volume are not charged twice for
              the same success.
            </p>

            <div className="mt-6 overflow-x-auto">
              <table className="w-full min-w-[30rem] text-sm">
                <caption className="sr-only">
                  Monthly rent and commission by plan
                </caption>
                <thead>
                  <tr className="border-b border-border text-left text-xs tracking-wide text-muted-foreground uppercase">
                    <th scope="col" className="pb-2 font-semibold">
                      Plan
                    </th>
                    <th scope="col" className="pb-2 font-semibold">
                      Monthly
                    </th>
                    <th scope="col" className="pb-2 font-semibold">
                      Listings
                    </th>
                    <th scope="col" className="pb-2 font-semibold">
                      Commission
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {storePlans.map((plan) => (
                    <tr key={plan.slug}>
                      <th scope="row" className="py-3 text-left font-semibold">
                        {plan.name}
                      </th>
                      <td className="py-3">{formatNaira(plan.priceMonthly)}</td>
                      <td className="py-3">
                        {plan.listingLimit ?? "Unlimited"}
                      </td>
                      <td className="py-3 font-medium text-primary">
                        {plan.commissionRate}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
