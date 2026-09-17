"use client";

import { AlertTriangle, X } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { Button } from "@/components/ui/button";
import {
  clearCartSyncNotice,
  type CartSyncNotice,
} from "@/features/cart/lib/sync-cart-after-auth";
import { queryKeys } from "@/lib/query-client";
import { cn } from "@/lib/utils";

export function CartSyncNotice({ className }: { className?: string }) {
  const queryClient = useQueryClient();
  const { data: notice } = useQuery<CartSyncNotice | undefined>({
    queryKey: queryKeys.cartSyncNotice,
    queryFn: () => undefined,
    enabled: false,
    staleTime: Number.POSITIVE_INFINITY,
  });

  if (!notice?.message) {
    return null;
  }

  return (
    <div
      className={cn(
        "border-b border-warning/40 bg-warning-soft px-4 py-2.5 text-sm text-foreground",
        className,
      )}
      role="status"
    >
      <div className="mx-auto flex max-w-[1400px] items-start gap-3 sm:px-2">
        <AlertTriangle
          className="mt-0.5 size-4 shrink-0 text-warning"
          aria-hidden
        />
        <p className="min-w-0 flex-1">{notice.message}</p>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-8 shrink-0"
          aria-label="Dismiss cart sync notice"
          onClick={() => clearCartSyncNotice(queryClient)}
        >
          <X className="size-4" />
        </Button>
      </div>
    </div>
  );
}
