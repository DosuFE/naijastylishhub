import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
export default function AdminDashboardPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl font-bold">Admin dashboard</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          Manage catalog listings and order fulfillment from the links below.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Products</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-muted-foreground">
            <p>Create, edit, publish, and manage seller product listings.</p>
            <Link href="/admin/products" className={buttonVariants({ variant: "outline" })}>
              Manage products
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Orders</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-muted-foreground">
            <p>Review and update fulfillment status for customer orders.</p>
            <Link href="/admin/orders" className={buttonVariants({ variant: "primary" })}>
              Manage orders
            </Link>
          </CardContent>
        </Card>
      </div>

    </div>
  );
}
