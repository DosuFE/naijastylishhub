/**
 * Store space a designer rents before they can publish.
 *
 * Mirrors `database/seeds/store-plans.seed.ts` on the API, which is the
 * authoritative source — pricing lives in the database so commercial terms
 * can change without a deploy. Replace with a fetch once the endpoint ships.
 */
export interface StorePlanView {
  name: string;
  slug: string;
  tagline: string;
  priceMonthly: number;
  priceYearly: number;
  commissionRate: number;
  listingLimit: number | null;
  highlights: string[];
  isMostPopular: boolean;
}

export const storePlans: StorePlanView[] = [
  {
    name: "Stall",
    slug: "stall",
    tagline: "A starting corner for tailors and new labels testing the market.",
    priceMonthly: 5000,
    priceYearly: 50000,
    commissionRate: 12,
    listingLimit: 25,
    highlights: [
      "25 active listings",
      "5 photos per listing",
      "Storefront page with your logo",
      "Order and message inbox",
    ],
    isMostPopular: false,
  },
  {
    name: "Shop",
    slug: "shop",
    tagline: "For established designers selling steadily across categories.",
    priceMonthly: 15000,
    priceYearly: 150000,
    commissionRate: 8,
    listingLimit: 150,
    highlights: [
      "150 active listings",
      "10 photos per listing",
      "2 featured homepage slots monthly",
      "Sales and traffic analytics",
      "Verified shop badge",
    ],
    isMostPopular: true,
  },
  {
    name: "Showroom",
    slug: "showroom",
    tagline: "Full brand presence for houses running collections and bespoke.",
    priceMonthly: 40000,
    priceYearly: 400000,
    commissionRate: 5,
    listingLimit: null,
    highlights: [
      "Unlimited listings",
      "20 photos per listing",
      "8 featured homepage slots monthly",
      "Custom-branded storefront",
      "Bespoke and made-to-order tools",
      "Priority support and account manager",
    ],
    isMostPopular: false,
  },
];
