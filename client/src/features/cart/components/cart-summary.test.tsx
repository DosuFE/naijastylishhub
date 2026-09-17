import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...props
  }: {
    href: string;
    children: React.ReactNode;
    [key: string]: unknown;
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

vi.mock("@/features/auth/hooks/use-auth-context", () => ({
  useAuth: () => ({ isAuthenticated: true }),
}));

vi.mock("@/features/cart/hooks/use-cart", () => ({
  useCart: () => ({
    data: {
      itemCount: 1,
      subtotal: 15000,
      items: [
        {
          id: "line-1",
          lineTotal: 15000,
          quantity: 1,
          product: { name: "Ankara Dress" },
          variant: { size: "M", color: "Blue" },
        },
      ],
    },
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
  useClearCart: () => ({ isPending: false, mutate: vi.fn() }),
}));

import { CartSummary } from "@/features/cart/components/cart-summary";
import type { CartResponse } from "@/types/cart";

const cart = {
  id: "cart-1",
  currency: "NGN",
  itemCount: 1,
  subtotal: 15000,
  isGuest: false,
  expiresAt: null,
  items: [
    {
      id: "line-1",
      productId: "product-1",
      variantId: "variant-1",
      quantity: 1,
      unitPrice: 15000,
      currentUnitPrice: 15000,
      priceChanged: false,
      lineTotal: 15000,
      customization: null,
      note: null,
      product: {
        id: "product-1",
        name: "Ankara Dress",
        slug: "ankara-dress",
        imageUrl: null,
        fulfilmentType: "ready_to_wear",
      },
      variant: {
        id: "variant-1",
        size: "M",
        color: "Blue",
        isActive: true,
      },
      availableStock: 5,
      inStock: true,
    },
  ],
} satisfies CartResponse;

describe("CartSummary checkout button", () => {
  it("enables proceed to checkout when the cart has items", () => {
    const html = renderToStaticMarkup(<CartSummary cart={cart} />);

    expect(html).toContain("Proceed to checkout");
    expect(html).not.toContain("Checkout coming soon");
    expect(html).not.toContain('disabled title="Checkout coming soon"');
  });
});

describe("Checkout guest redirect", () => {
  it("uses login callback redirect for checkout", () => {
    const sourcePath = resolve(
      dirname(fileURLToPath(import.meta.url)),
      "cart-summary.tsx",
    );
    const source = readFileSync(sourcePath, "utf8");

    expect(source).toContain('buildProtectedRouteLoginRedirect("/checkout")');
    expect(source).toContain('router.push("/checkout")');
  });
});
