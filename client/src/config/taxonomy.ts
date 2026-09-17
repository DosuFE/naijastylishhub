/**
 * Storefront navigation taxonomy.
 *
 * Labels and icons only — the authoritative tree, including each style's
 * cultural meaning, is seeded on the API (`database/seeds/categories.seed.ts`).
 * This mirrors the slugs so links resolve once the categories endpoint ships.
 */

export interface CategoryLink {
  label: string;
  slug: string;
}

/** The three top-level departments. Narrow so lookups stay exhaustive. */
export type DepartmentSlug = "men" | "women" | "unisex";

export interface Department {
  label: string;
  slug: DepartmentSlug;
  icon: string;
  blurb: string;
  categories: CategoryLink[];
}

export const departments: Department[] = [
  {
    label: "Men",
    slug: "men",
    icon: "UserRound",
    blurb: "Ceremonial robes to tailored corporate native",
    categories: [
      { label: "Agbada", slug: "agbada" },
      { label: "Senator", slug: "senator" },
      { label: "Kaftan", slug: "kaftan" },
      { label: "Native wear", slug: "native-wear" },
      { label: "Ankara", slug: "men-ankara" },
      { label: "Traditional attire", slug: "men-traditional-attire" },
      { label: "Corporate & native", slug: "corporate-native" },
    ],
  },
  {
    label: "Women",
    slug: "women",
    icon: "Sparkles",
    blurb: "Hand-tied gele and lace to contemporary silhouettes",
    categories: [
      { label: "Ankara", slug: "women-ankara" },
      { label: "Lace", slug: "lace" },
      { label: "Aso-Ebi", slug: "aso-ebi" },
      { label: "Traditional dresses", slug: "traditional-dresses" },
      { label: "Gowns", slug: "gowns" },
      { label: "Wedding gowns", slug: "wedding-gowns" },
      { label: "Skirts & blouses", slug: "skirts-blouses" },
      { label: "Hijab & modest", slug: "modest-fashion" },
      { label: "Modern African", slug: "modern-african" },
    ],
  },
  {
    label: "Unisex",
    slug: "unisex",
    icon: "Users",
    blurb: "Fabrics, footwear and the pieces that finish an outfit",
    categories: [
      { label: "Fabrics", slug: "fabrics" },
      { label: "Shoes", slug: "shoes" },
      { label: "Bags", slug: "bags" },
      { label: "Caps", slug: "caps" },
      { label: "Fashion accessories", slug: "accessories" },
    ],
  },
];

/** Flat list for the search dropdown. */
export const searchCategories = [
  "All categories",
  ...departments.flatMap((department) =>
    department.categories.map(
      (category) => `${department.label} · ${category.label}`,
    ),
  ),
];

/** The nav strip under the header. */
export const categoryNav = [
  { label: "All categories", href: "/categories" },
  { label: "Men", href: "/c/men" },
  { label: "Women", href: "/c/women" },
  { label: "Unisex", href: "/c/unisex" },
  { label: "Agbada", href: "/c/agbada" },
  { label: "Lace", href: "/c/lace" },
  { label: "Aso-Ebi", href: "/c/aso-ebi" },
  { label: "Wedding", href: "/c/wedding-gowns" },
  { label: "Fabrics", href: "/c/fabrics" },
  { label: "Brands", href: "/brands" },
  { label: "Designers", href: "/designers" },
  { label: "Sell with us", href: "/sell" },
];

/**
 * Curated styles highlighted on the landing page, with a short form of the
 * meaning held on the API. Kept brief deliberately — the full text belongs on
 * the category page, not the homepage.
 */
export interface StyleMeaning {
  label: string;
  slug: string;
  origin: string;
  meaning: string;
  swatch: number;
}

export const styleMeanings: StyleMeaning[] = [
  {
    label: "Agbada",
    slug: "agbada",
    origin: "Yoruba, South-West",
    meaning:
      "The volume of fabric was historically a display of wealth, and the embroidery around the chest still signals rank. Worn when a man is meant to be the most important person present.",
    swatch: 0,
  },
  {
    label: "Aso-Ebi",
    slug: "aso-ebi",
    origin: "Yoruba, now nationwide",
    meaning:
      "Literally \"family cloth\". The celebrant picks a fabric and everyone close to them wears it, turning a hall of matching colour into a visible map of who belongs to whom.",
    swatch: 3,
  },
  {
    label: "Isiagu",
    slug: "men-traditional-attire",
    origin: "Igbo, South-East",
    meaning:
      "Patterned with lion heads and worn with a red cap that titled men earn rather than buy. It names a man's lineage before he has said anything.",
    swatch: 8,
  },
  {
    label: "Gele",
    slug: "accessories",
    origin: "Yoruba headwrap",
    meaning:
      "A hand-tied gele can take longer to build than the dress took to sew. Its height and the sharpness of its folds are judged closely at every event.",
    swatch: 9,
  },
  {
    label: "Adire",
    slug: "fabrics",
    origin: "Abeokuta, Ogun State",
    meaning:
      "Indigo resist-dyed by hand, tied or stitched before dyeing so no two lengths repeat. Valued as craft in its own right, before anyone cuts it.",
    swatch: 6,
  },
  {
    label: "Senator",
    slug: "senator",
    origin: "Nationwide",
    meaning:
      "Named for the legislators who made it a uniform in the 1990s. Native wear stripped of ceremony — what a man wears to look serious rather than celebratory.",
    swatch: 2,
  },
];
