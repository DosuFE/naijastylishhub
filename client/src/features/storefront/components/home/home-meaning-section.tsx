import { MeaningSection } from "@/components/marketplace/meaning-section";
import { SectionHeader } from "@/components/marketplace/section-header";

export function HomeMeaningSection() {
  return (
    <section aria-labelledby="meaning-heading" className="min-w-0">
      <SectionHeader
        id="meaning-heading"
        title="Every piece has a meaning"
        subtitle="What each style signifies, and who traditionally wears it"
        href="/categories"
        linkLabel="Explore all styles"
      />
      <MeaningSection />
    </section>
  );
}
