import { SectionHeader } from "@/components/marketplace/section-header";
import { CategoryDepartmentPanel } from "@/features/catalog/components/categories-directory";

/** Category discovery uses {@link useCategoryTree} — prefetched on the home page. */
export function HomeCategorySection() {
  return (
    <section aria-labelledby="departments-heading" className="min-w-0">
      <SectionHeader
        id="departments-heading"
        title="Shop every category"
        subtitle="Men, women and unisex — from ceremonial dress to fabrics by the yard"
        href="/categories"
      />
      <CategoryDepartmentPanel />
    </section>
  );
}
