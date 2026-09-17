import type { Metadata } from "next";

import { siteConfig } from "@/config/site";

/** Static default Open Graph / Twitter card image served from `public/`. */
export const DEFAULT_OG_IMAGE_PATH = "/og-default.png";

export type PageMetadataInput = {
  title: Metadata["title"];
  description: string;
  /** Site path only — query strings are not allowed in canonical URLs. */
  canonicalPath: string;
  /** Path under `public/` or absolute HTTPS URL. Defaults to `DEFAULT_OG_IMAGE_PATH`. */
  ogImage?: string;
  robots?: Metadata["robots"];
  openGraph?: Metadata["openGraph"];
  twitter?: Metadata["twitter"];
};

function normalizeCanonicalPath(path: string): string {
  const trimmed = path.trim();

  if (!trimmed || trimmed === "/") {
    return "/";
  }

  const withoutQuery = trimmed.split("?")[0]?.split("#")[0] ?? trimmed;
  const withLeadingSlash = withoutQuery.startsWith("/")
    ? withoutQuery
    : `/${withoutQuery}`;

  return withLeadingSlash.replace(/\/+$/, "") || "/";
}

/** Builds an absolute URL from a site path using the configured public origin. */
export function buildAbsoluteUrl(path: string): string {
  return new URL(normalizeCanonicalPath(path), siteConfig.url).href;
}

export function buildCanonicalPath(path: string): string {
  return normalizeCanonicalPath(path);
}

export function buildDefaultOgImageUrl(): string {
  return buildAbsoluteUrl(DEFAULT_OG_IMAGE_PATH);
}

function resolveAbsoluteImageUrl(image: string): string {
  if (image.startsWith("http://") || image.startsWith("https://")) {
    return image;
  }

  const path = image.startsWith("/") ? image : `/${image}`;
  return buildAbsoluteUrl(path);
}

function resolveTitleString(title: Metadata["title"]): string {
  if (typeof title === "string") {
    return title;
  }

  if (title && typeof title === "object") {
    if ("absolute" in title && title.absolute) {
      return title.absolute;
    }

    if ("default" in title && title.default) {
      return title.default;
    }
  }

  return siteConfig.name;
}

/**
 * Builds consistent page metadata with canonical URL, Open Graph, and Twitter defaults.
 * Relies on root `metadataBase` for relative canonical paths and inherited globals.
 */
export function buildPageMetadata(input: PageMetadataInput): Metadata {
  const canonical = buildCanonicalPath(input.canonicalPath);
  const ogImageUrl = resolveAbsoluteImageUrl(
    input.ogImage ?? DEFAULT_OG_IMAGE_PATH,
  );
  const titleString = resolveTitleString(input.title);

  return {
    title: input.title,
    description: input.description,
    ...(input.robots !== undefined ? { robots: input.robots } : {}),
    alternates: { canonical },
    openGraph: {
      type: "website",
      locale: siteConfig.locale,
      url: canonical,
      siteName: siteConfig.name,
      title: titleString,
      description: input.description,
      images: [{ url: ogImageUrl }],
      ...input.openGraph,
    },
    twitter: {
      card: "summary_large_image",
      title: titleString,
      description: input.description,
      images: [ogImageUrl],
      ...input.twitter,
    },
  };
}

/** Canonical path for a sell plan detail page. */
export function buildSellPlanCanonicalPath(slug: string): string {
  return buildCanonicalPath(`/sell/plans/${slug.trim()}`);
}
