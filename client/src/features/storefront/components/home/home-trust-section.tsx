import { TrustBand } from "@/components/marketplace/trust-band";

export function HomeTrustSection() {
  return (
    <section aria-labelledby="trust-heading" className="min-w-0">
      <h2 id="trust-heading" className="sr-only">
        Why shop with us
      </h2>
      <TrustBand />
    </section>
  );
}
