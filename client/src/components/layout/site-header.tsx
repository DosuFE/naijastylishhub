import Link from "next/link";

import { SearchBar } from "@/components/marketplace/search-bar";
import { CategoryNav } from "@/components/layout/category-nav";
import { MobileNavSheet } from "@/components/layout/mobile-nav-sheet";
import { TopBar } from "@/components/layout/top-bar";
import { HeaderAccountMenu } from "@/features/auth/components/header-account-menu";
import { CartBadge } from "@/features/cart/components/cart-badge";
import { CartSyncNotice } from "@/features/cart/components/cart-sync-notice";
import { siteConfig } from "@/config/site";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 bg-card/95 backdrop-blur-md">
      <CartSyncNotice />
      <TopBar />

      <div className="border-b border-border">
        <div className="mx-auto flex max-w-[1400px] items-center gap-4 px-4 py-3 sm:px-6">
          <MobileNavSheet />

          <Link href="/" className="flex shrink-0 items-center gap-2.5">
            <span className="bg-brand-gradient grid size-9 place-items-center rounded-lg text-sm font-bold text-white">
              {siteConfig.shortName}
            </span>
            <span className="hidden font-display text-lg leading-none font-semibold tracking-tight sm:block">
              NaijaStyle<span className="text-primary">Hub</span>
            </span>
          </Link>

          <SearchBar className="mx-2 hidden md:flex" />

          <div className="ml-auto flex shrink-0 items-center gap-1">
            <HeaderAccountMenu compact />

            <CartBadge />
          </div>
        </div>

        <div className="px-4 pb-3 sm:px-6 md:hidden">
          <SearchBar />
        </div>
      </div>

      <div className="hidden lg:block">
        <CategoryNav />
      </div>
    </header>
  );
}
