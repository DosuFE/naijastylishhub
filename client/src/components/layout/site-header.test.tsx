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

vi.mock("@/components/layout/top-bar", () => ({
  TopBar: () => null,
}));

vi.mock("@/components/layout/category-nav", () => ({
  CategoryNav: () => null,
}));

vi.mock("@/components/layout/mobile-nav-sheet", () => ({
  MobileNavSheet: () => <div data-nav="mobile" />,
}));

vi.mock("@/components/marketplace/search-bar", () => ({
  SearchBar: () => <input type="search" />,
}));

vi.mock("@/features/auth/components/header-account-menu", () => ({
  HeaderAccountMenu: () => <div data-nav="account" />,
}));

vi.mock("@/features/cart/components/cart-badge", () => ({
  CartBadge: () => (
    <a href="/cart" data-nav="cart">
      Cart
    </a>
  ),
}));

vi.mock("@/features/cart/components/cart-sync-notice", () => ({
  CartSyncNotice: () => null,
}));

import { SiteHeader } from "./site-header";

describe("SiteHeader navigation", () => {
  it("does not expose dead notification or wishlist links", () => {
    const html = renderToStaticMarkup(<SiteHeader />);

    expect(html).not.toContain("/notifications");
    expect(html).not.toContain("/account/wishlist");
    expect(html).not.toMatch(/aria-label="Notifications"/);
    expect(html).not.toMatch(/aria-label="Wishlist"/);
  });

  it("keeps home logo link and primary navigation affordances", () => {
    const html = renderToStaticMarkup(<SiteHeader />);

    expect(html).toContain('href="/"');
    expect(html).toContain('data-nav="cart"');
    expect(html).toContain('data-nav="account"');
  });
});
