import type { Metadata } from "next";

import { PaymentCallbackShell } from "@/features/checkout/components/payment-callback-content";
import { siteConfig } from "@/config/site";
import { NOINDEX_FOLLOW_ROBOTS } from "@/lib/seo/search-metadata";

export const metadata: Metadata = {
  title: "Payment confirmation",
  description: `Confirm your ${siteConfig.name} payment.`,
  alternates: { canonical: `${siteConfig.url}/checkout/payment-callback` },
  robots: NOINDEX_FOLLOW_ROBOTS,
};

export default function PaymentCallbackPage() {
  return (
    <div className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6">
      <h1 className="font-display text-3xl font-bold">Payment confirmation</h1>
      <PaymentCallbackShell />
    </div>
  );
}
