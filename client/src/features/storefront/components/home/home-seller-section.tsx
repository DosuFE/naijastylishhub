import { StoreSpaceSection } from "@/components/marketplace/store-space-section";

export function HomeSellerSection() {
  return (
    <section aria-labelledby="sell-heading" className="min-w-0">
      <h2 id="sell-heading" className="sr-only">
        Sell on NaijaStyleHub
      </h2>
      <StoreSpaceSection />
    </section>
  );
}
