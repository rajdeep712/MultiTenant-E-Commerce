"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { RECENT_ORDERS } from "@/temp/seller-dashboard-data";

const mockFetch = <T,>(data: T, delay = 1500): Promise<T> =>
  new Promise((r) => setTimeout(() => r(data), delay));

type Order = (typeof RECENT_ORDERS)[number];

function RecentOrdersSkeleton() {
  return (
    <Card className="border-border shadow-sm lg:col-span-2">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-3 w-16" />
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="flex items-center justify-between py-1">
              <div className="flex items-center gap-3">
                <Skeleton className="h-8 w-8 rounded-lg" />
                <div className="space-y-1">
                  <Skeleton className="h-3 w-24" />
                  <Skeleton className="h-2.5 w-32" />
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Skeleton className="h-3 w-14" />
                <Skeleton className="h-5 w-16 rounded-full" />
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

export function RecentOrdersCard() {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    mockFetch(RECENT_ORDERS, 1800).then((data) => {
      setOrders(data);
      setLoading(false);
    });
  }, []);

  if (loading) return <RecentOrdersSkeleton />;

  return (
    <Card className="border-border shadow-sm lg:col-span-2">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-semibold text-foreground">
            Recent Orders
          </CardTitle>
          <Link
            href="/orders"
            className="text-[11px] font-medium text-foreground hover:underline"
          >
            View all
          </Link>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {orders!.map((o) => (
            <div
              key={o.id}
              className="flex items-center justify-between py-1"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-muted text-[10px] font-bold text-foreground">
                  {o.customer.charAt(0)}
                </div>
                <div>
                  <p className="text-xs font-medium text-foreground">
                    {o.customer}
                  </p>
                  <p className="text-[10px] text-muted-foreground">
                    {o.id} &middot; {o.time}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs font-semibold text-foreground">
                  {o.amount}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                    o.status === "Delivered"
                      ? "bg-accent text-accent-foreground"
                      : o.status === "Shipped"
                        ? "bg-muted text-foreground"
                        : o.status === "Processing"
                          ? "bg-muted text-foreground"
                          : "bg-muted text-muted-foreground"
                  }`}
                >
                  {o.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
