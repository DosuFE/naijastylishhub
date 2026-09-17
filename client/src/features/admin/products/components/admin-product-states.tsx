import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export function AdminProductsPageSkeleton() {
  return (
    <div className="mt-8 space-y-3" aria-hidden>
      {Array.from({ length: 4 }).map((_, index) => (
        <div
          key={index}
          className="h-24 animate-pulse rounded-xl border border-border bg-muted/40"
        />
      ))}
    </div>
  );
}

export function AdminProductsEmptyState({ hasFilters }: { hasFilters: boolean }) {
  return (
    <Card className="mt-8">
      <CardContent className="py-10 text-center text-sm text-muted-foreground">
        {hasFilters
          ? "No products match your filters. Try clearing search or status."
          : "No products yet. Create the first listing for a seller."}
      </CardContent>
    </Card>
  );
}

export function AdminProductErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <Card className="mt-8 border-destructive/30">
      <CardContent className="flex flex-col items-start gap-4 py-8">
        <p className="text-sm text-destructive">{message}</p>
        {onRetry ? (
          <Button type="button" variant="outline" size="sm" onClick={onRetry}>
            Try again
          </Button>
        ) : null}
      </CardContent>
    </Card>
  );
}
