import { StorePlanTier } from '../../common/enums/store.enum';

/**
 * The three grades of space a designer can rent.
 *
 * Commission falls as rent rises, so a brand doing volume is not charged
 * twice for the same success. Amounts are in Naira.
 */
export interface StorePlanSeed {
  name: string;
  slug: string;
  tier: StorePlanTier;
  description: string;
  priceMonthly: number;
  priceYearly: number;
  listingLimit: number | null;
  imagesPerListing: number;
  commissionRate: string;
  featuredSlots: number;
  hasAnalytics: boolean;
  hasPrioritySupport: boolean;
  hasCustomStorefront: boolean;
  badgeLabel: string | null;
  highlights: string[];
  position: number;
  isMostPopular: boolean;
}

export const STORE_PLAN_SEED: StorePlanSeed[] = [
  {
    name: 'Stall',
    slug: 'stall',
    tier: StorePlanTier.STALL,
    description:
      'A starting corner for tailors and new labels testing the market.',
    priceMonthly: 5000,
    priceYearly: 50000,
    listingLimit: 25,
    imagesPerListing: 5,
    commissionRate: '12.00',
    featuredSlots: 0,
    hasAnalytics: false,
    hasPrioritySupport: false,
    hasCustomStorefront: false,
    badgeLabel: null,
    highlights: [
      '25 active listings',
      '5 photos per listing',
      '12% commission per sale',
      'Storefront page with your logo',
      'Order and message inbox',
    ],
    position: 1,
    isMostPopular: false,
  },
  {
    name: 'Shop',
    slug: 'shop',
    tier: StorePlanTier.SHOP,
    description:
      'For established designers selling steadily across several categories.',
    priceMonthly: 15000,
    priceYearly: 150000,
    listingLimit: 150,
    imagesPerListing: 10,
    commissionRate: '8.00',
    featuredSlots: 2,
    hasAnalytics: true,
    hasPrioritySupport: false,
    hasCustomStorefront: false,
    badgeLabel: 'Verified shop',
    highlights: [
      '150 active listings',
      '10 photos per listing',
      '8% commission per sale',
      '2 featured homepage slots monthly',
      'Sales and traffic analytics',
      'Verified shop badge',
    ],
    position: 2,
    isMostPopular: true,
  },
  {
    name: 'Showroom',
    slug: 'showroom',
    tier: StorePlanTier.SHOWROOM,
    description:
      'Full brand presence for houses running collections and bespoke commissions.',
    priceMonthly: 40000,
    priceYearly: 400000,
    listingLimit: null,
    imagesPerListing: 20,
    commissionRate: '5.00',
    featuredSlots: 8,
    hasAnalytics: true,
    hasPrioritySupport: true,
    hasCustomStorefront: true,
    badgeLabel: 'Flagship brand',
    highlights: [
      'Unlimited listings',
      '20 photos per listing',
      '5% commission per sale',
      '8 featured homepage slots monthly',
      'Custom-branded storefront',
      'Bespoke and made-to-order tools',
      'Priority support and account manager',
    ],
    position: 3,
    isMostPopular: false,
  },
];
