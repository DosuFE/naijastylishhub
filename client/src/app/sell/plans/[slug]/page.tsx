import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Check, ChevronRight } from "lucide-react";

import { storePlans } from "@/config/store-plans";
import {
  buildPageMetadata,
  buildSellPlanCanonicalPath,
} from "@/lib/seo/metadata";
import { cn, formatNaira } from "@/lib/utils";

type Params = { slug: string };

const planBySlug = new Map(storePlans.map((plan) => [plan.slug, plan]));

export function generateStaticParams(): Params[] {
  return storePlans.map((plan) => ({ slug: plan.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { slug } = await params;
  const plan = planBySlug.get(slug);

  return plan
    ? buildPageMetadata({
        title: `${plan.name} space`,
        description: plan.tagline,
        canonicalPath: buildSellPlanCanonicalPath(slug),
      })
    : {};
}

export default async function PlanPage({
  params,
}: {
  params: Promise<Params>;
}) {
  const { slug } = await params;
  const plan = planBySlug.get(slug);

  if (!plan) {
    notFound();
  }

  const yearlySaving = plan.priceMonthly * 12 - plan.priceYearly;

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 sm:py-8">
      <nav aria-label="Breadcrumb">
        <ol className="flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
          <li className="flex items-center gap-1">
            <Link href="/sell" className="hover:text-primary hover:underline">
              Sell with us
            </Link>
            <ChevronRight className="size-3" aria-hidden />
          </li>
          <li className="font-medium text-foreground" aria-current="page">
            {plan.name} space
          </li>
        </ol>
      </nav>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1.5fr_1fr]">
        <div>
          <h1 className="font-display text-3xl font-bold sm:text-4xl">
            {plan.name} space
          </h1>
          <p className="mt-3 max-w-2xl text-sm text-muted-foreground sm:text-base">
            {plan.tagline}
          </p>

          <h2 className="mt-10 text-lg font-bold">What the space includes</h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {plan.highlights.map((highlight) => (
              <li
                key={highlight}
                className="flex gap-2 rounded-lg border border-border bg-card p-3 text-sm"
              >
                <Check className="mt-0.5 size-4 shrink-0 text-success" />
                <span>{highlight}</span>
              </li>
            ))}
          </ul>

          <h2 className="mt-10 text-lg font-bold">Before you pay</h2>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Your space begins the moment payment is confirmed and runs for the
            full term. If a term lapses your listings are hidden rather than
            deleted, so nothing is lost if you renew later. You can move up a
            plan at any point and only pay the difference for the remaining
            days.
          </p>
        </div>

        <aside className="lg:sticky lg:top-40 lg:self-start">
          <div
            className={cn(
              "rounded-2xl border p-6",
              plan.isMostPopular
                ? "border-primary bg-secondary shadow-brand"
                : "border-border bg-card",
            )}
          >
            <p className="flex items-baseline gap-1">
              <span className="font-display text-4xl font-bold">
                {formatNaira(plan.priceMonthly)}
              </span>
              <span className="text-sm text-muted-foreground">/month</span>
            </p>

            <dl className="mt-5 space-y-2 border-t border-border pt-5 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Yearly</dt>
                <dd className="font-medium">{formatNaira(plan.priceYearly)}</dd>
              </div>
              {yearlySaving > 0 && (
                <div className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">You save yearly</dt>
                  <dd className="font-medium text-success">
                    {formatNaira(yearlySaving)}
                  </dd>
                </div>
              )}
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Commission per sale</dt>
                <dd className="font-medium">{plan.commissionRate}%</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Active listings</dt>
                <dd className="font-medium">
                  {plan.listingLimit ?? "Unlimited"}
                </dd>
              </div>
            </dl>

            <Link
              href={`/register?intent=sell&plan=${plan.slug}`}
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover"
            >
              Rent this space
              <ArrowRight className="size-4" />
            </Link>

            <p className="mt-3 text-center text-xs text-muted-foreground">
              Billed in Naira. Cancel any time before renewal.
            </p>
          </div>

          <ul className="mt-4 space-y-2">
            {storePlans
              .filter((other) => other.slug !== plan.slug)
              .map((other) => (
                <li key={other.slug}>
                  <Link
                    href={`/sell/plans/${other.slug}`}
                    className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card px-4 py-3 text-sm transition-colors hover:border-brand-300 hover:text-primary"
                  >
                    <span className="font-medium">Compare {other.name}</span>
                    <span className="text-muted-foreground">
                      {formatNaira(other.priceMonthly)}/mo
                    </span>
                  </Link>
                </li>
              ))}
          </ul>
        </aside>
      </div>
    </div>
  );
}
