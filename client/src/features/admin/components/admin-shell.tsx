"use client";

import type { ReactNode } from "react";

import { AdminHeader } from "@/features/admin/components/admin-header";
import { AdminSidebar } from "@/features/admin/components/admin-sidebar";

export function AdminShell({ children }: { children: ReactNode }) {
  return (
    <div className="border-t border-border bg-muted/30">
      <AdminHeader />
      <div className="mx-auto flex w-full max-w-[1600px] gap-0 lg:gap-8">
        <aside className="hidden w-56 shrink-0 border-r border-border bg-card px-4 py-6 lg:block">
          <AdminSidebar />
        </aside>
        <div className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">{children}</div>
      </div>
    </div>
  );
}
