"use client";

import { Menu } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetTrigger,
} from "@/components/ui/sheet";
import { AdminSidebar } from "@/features/admin/components/admin-sidebar";
import { useLogout, useProfile } from "@/features/auth/hooks/use-auth";
import {
  getProfileDisplayName,
  handleAccountSignOut,
} from "@/features/auth/lib/profile-display";
import type { Role } from "@/types/auth";

function formatStaffRoleLabel(role: Role): string {
  if (role === "super_admin") {
    return "Super admin";
  }

  if (role === "admin") {
    return "Admin";
  }

  return role;
}

export function AdminHeader() {
  const profile = useProfile();
  const logout = useLogout();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const user = profile.data;
  const displayName = getProfileDisplayName(user);
  const roleLabel = user ? formatStaffRoleLabel(user.role) : "";

  return (
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-card px-4 py-3 sm:px-6">
      <div className="flex items-center gap-3">
        <div className="lg:hidden">
          <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
            <SheetTrigger
              className="inline-flex size-10 items-center justify-center rounded-lg border border-border bg-background text-foreground hover:bg-secondary"
              aria-label="Open admin menu"
            >
              <Menu className="size-5" />
            </SheetTrigger>
            <SheetContent title="Admin menu">
              <AdminSidebar onNavigate={() => setMobileNavOpen(false)} />
            </SheetContent>
          </Sheet>
        </div>
        <div>
          <p className="font-display text-lg font-semibold text-foreground">
            Admin
          </p>
          <p className="text-xs text-muted-foreground">NaijaStyleHub operations</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 text-sm">
        {user ? (
          <div className="text-right">
            <p className="font-medium text-foreground">{displayName}</p>
            <p className="text-xs text-muted-foreground">{roleLabel}</p>
          </div>
        ) : null}
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={logout.isPending}
          onClick={() => handleAccountSignOut(() => logout.mutate())}
        >
          {logout.isPending ? "Signing out…" : "Sign out"}
        </Button>
      </div>
    </header>
  );
}
