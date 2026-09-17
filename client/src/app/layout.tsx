import type { Metadata, Viewport } from "next";
import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import { Outfit, Plus_Jakarta_Sans } from "next/font/google";

import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { AppProviders } from "@/providers";
import { brandColors } from "@/config/brand";
import { siteConfig } from "@/config/site";
import { prefetchCategoryTree } from "@/lib/catalog-prefetch";
import { getQueryClient } from "@/lib/query-client";
import { buildDefaultOgImageUrl } from "@/lib/seo/metadata";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
  display: "swap",
});

const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: `${siteConfig.name} — ${siteConfig.tagline}`,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
  keywords: [...siteConfig.keywords],
  applicationName: siteConfig.name,
  openGraph: {
    type: "website",
    locale: siteConfig.locale,
    url: siteConfig.url,
    siteName: siteConfig.name,
    title: `${siteConfig.name} — ${siteConfig.tagline}`,
    description: siteConfig.description,
    images: [{ url: buildDefaultOgImageUrl() }],
  },
  twitter: {
    card: "summary_large_image",
    title: `${siteConfig.name} — ${siteConfig.tagline}`,
    description: siteConfig.description,
    images: [buildDefaultOgImageUrl()],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: brandColors.primary },
    { media: "(prefers-color-scheme: dark)", color: brandColors.primaryDark },
  ],
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const queryClient = getQueryClient();

  await prefetchCategoryTree(queryClient);

  return (
    <html
      lang="en-NG"
      className={`${plusJakarta.variable} ${outfit.variable} h-full`}
      suppressHydrationWarning
    >
      <body className="flex min-h-full flex-col">
        <AppProviders>
          <HydrationBoundary state={dehydrate(queryClient)}>
            <SiteHeader />
            <main className="flex-1">{children}</main>
            <SiteFooter />
          </HydrationBoundary>
        </AppProviders>
      </body>
    </html>
  );
}
