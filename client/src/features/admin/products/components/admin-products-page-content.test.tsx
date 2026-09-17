import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

const useAdminProducts = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  useSearchParams: () => new URLSearchParams("page=1"),
}));

vi.mock("@/features/admin/products/hooks/use-admin-products", () => ({
  useAdminProducts: (...args: unknown[]) => useAdminProducts(...args),
  usePublishAdminProduct: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useUnpublishAdminProduct: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useDeleteAdminProduct: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));

import { AdminProductsPageContent } from "@/features/admin/products/components/admin-products-page-content";

function renderPage() {
  const queryClient = new QueryClient();

  return renderToStaticMarkup(
    <QueryClientProvider client={queryClient}>
      <AdminProductsPageContent />
    </QueryClientProvider>,
  );
}

describe("AdminProductsPageContent", () => {
  it("shows loading skeleton", () => {
    useAdminProducts.mockReturnValue({
      isLoading: true,
      isError: false,
      data: undefined,
    });

    const html = renderPage();
    expect(html).toContain("Products");
    expect(html).toContain("animate-pulse");
  });

  it("renders product rows", () => {
    useAdminProducts.mockReturnValue({
      isLoading: false,
      isError: false,
      isFetching: false,
      data: {
        items: [
          {
            id: "prod-1",
            name: "Agbada Set",
            slug: "agbada-set",
            sku: "NSH-001",
            status: "draft",
            basePrice: "78000",
            discountPrice: null,
            currency: "NGN",
            category: null,
            brand: null,
            designer: null,
            seller: {
              id: "seller-1",
              firstName: "Ada",
              lastName: "Okafor",
              email: "ada@example.com",
            },
            totalStock: 5,
            reservedStock: 0,
            primaryImageUrl: null,
            createdAt: "2026-01-01T00:00:00.000Z",
            updatedAt: "2026-01-02T00:00:00.000Z",
            publishedAt: null,
          },
        ],
        meta: { page: 1, totalPages: 1, limit: 20, totalItems: 1, hasNextPage: false, hasPreviousPage: false },
      },
    });

    const html = renderPage();
    expect(html).toContain("Agbada Set");
    expect(html).toContain("Create product");
  });

  it("shows empty state", () => {
    useAdminProducts.mockReturnValue({
      isLoading: false,
      isError: false,
      isFetching: false,
      data: {
        items: [],
        meta: { page: 1, totalPages: 1, limit: 20, totalItems: 0, hasNextPage: false, hasPreviousPage: false },
      },
    });

    const html = renderPage();
    expect(html).toContain("No products yet");
  });
});
