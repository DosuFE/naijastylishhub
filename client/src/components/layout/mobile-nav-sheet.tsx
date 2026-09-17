"use client";

import Link from "next/link";
import { LogOut, Menu, Search, ShoppingCart } from "lucide-react";
import { useState } from "react";

import {
  buildMobileNavSections,
  resolveMobileNavAuthLabels,
} from "@/components/layout/mobile-nav-content";
import {
  Sheet,
  SheetContent,
  SheetLinkItem,
  SheetSection,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useAuth } from "@/features/auth/hooks/use-auth-context";
import { useLogout, useProfile } from "@/features/auth/hooks/use-auth";
import {
  handleAccountSignOut,
  resolveHeaderAuthPresentation,
} from "@/features/auth/lib/profile-display";
import { useCategoryTree } from "@/features/catalog/hooks/use-catalog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function MobileNavSheet() {
  const [open, setOpen] = useState(false);
  const { isAuthenticated } = useAuth();
  const profileQuery = useProfile();
  const logout = useLogout();
  const categoryQuery = useCategoryTree();

  const presentation = resolveHeaderAuthPresentation({
    isAuthenticated,
    profile: profileQuery.data,
    isProfileLoading: profileQuery.isLoading,
    isProfileError: profileQuery.isError,
  });

  const sections = buildMobileNavSections({
    tree: categoryQuery.data,
    isLoading: categoryQuery.isLoading,
    isError: categoryQuery.isError,
  });

  const authLabels = resolveMobileNavAuthLabels(presentation);
  const closeSheet = () => setOpen(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        aria-label="Open menu"
        className="grid size-10 shrink-0 place-items-center rounded-lg text-foreground hover:bg-secondary lg:hidden"
      >
        <Menu className="size-5" />
      </SheetTrigger>

      <SheetContent title="Browse NaijaStyleHub">
        {categoryQuery.isError ? (
          <p className="sr-only">Category navigation is temporarily unavailable.</p>
        ) : null}

        <div className="space-y-6">
          <section className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Account
            </h3>
            {!isAuthenticated ? (
              <ul className="space-y-1">
                <li>
                  <Link
                    href="/login"
                    onClick={closeSheet}
                    className="block rounded-lg px-3 py-2 text-sm font-semibold text-primary hover:bg-secondary"
                  >
                    Sign in
                  </Link>
                </li>
                <li>
                  <Link
                    href="/register"
                    onClick={closeSheet}
                    className="block rounded-lg px-3 py-2 text-sm text-foreground hover:bg-secondary"
                  >
                    Register
                  </Link>
                </li>
              </ul>
            ) : (
              <div className="space-y-3 rounded-lg border border-border bg-secondary/40 px-3 py-3">
                {presentation.kind === "authenticated-loading" ? (
                  <div className="space-y-2" aria-busy="true">
                    <span className="block h-4 w-32 animate-pulse rounded bg-muted" />
                    <span className="sr-only">Loading account</span>
                  </div>
                ) : (
                  <div>
                    <p className="text-sm font-semibold text-foreground">
                      {authLabels.primaryLabel}
                    </p>
                    {authLabels.secondaryLabel ? (
                      <p className="truncate text-xs text-muted-foreground">
                        {authLabels.secondaryLabel}
                      </p>
                    ) : null}
                  </div>
                )}

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  fullWidth
                  disabled={logout.isPending}
                  onClick={() => {
                    handleAccountSignOut(() => {
                      logout.mutate();
                    });
                    closeSheet();
                  }}
                >
                  <LogOut className="size-4" />
                  {logout.isPending ? "Signing out..." : "Sign out"}
                </Button>
              </div>
            )}
          </section>

          <SheetSection
            title="Browse"
            aria-busy={categoryQuery.isLoading}
          >
            {categoryQuery.isLoading ? (
              <>
                {buildMobileNavSections({
                  tree: undefined,
                  isLoading: true,
                  isError: false,
                }).browse.map((item) => (
                  <li key={item.href}>
                    <span
                      aria-hidden="true"
                      className="block animate-pulse rounded-lg bg-muted px-3 py-2 text-sm text-transparent"
                    >
                      {item.label}
                    </span>
                  </li>
                ))}
              </>
            ) : (
              sections.browse.map((item) => (
                <SheetLinkItem
                  key={item.href}
                  href={item.href}
                  label={item.label}
                  onNavigate={closeSheet}
                />
              ))
            )}
          </SheetSection>

          <SheetSection title="Marketplace">
            {sections.marketplace.map((item) => (
              <SheetLinkItem
                key={item.href}
                href={item.href}
                label={item.label}
                emphasis={item.emphasis}
                onNavigate={closeSheet}
              />
            ))}
          </SheetSection>

          <SheetSection title="Quick actions">
            {sections.quickActions.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={closeSheet}
                  className={cn(
                    "flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-foreground transition-colors hover:bg-secondary",
                  )}
                >
                  {item.label === "Cart" ? (
                    <ShoppingCart className="size-4 text-primary" />
                  ) : (
                    <Search className="size-4 text-primary" />
                  )}
                  {item.label}
                </Link>
              </li>
            ))}
          </SheetSection>
        </div>
      </SheetContent>
    </Sheet>
  );
}
