"use client";

import Link from "next/link";
import { Store } from "lucide-react";

import type { StorefrontStore } from "@/lib/storefront-types";
import { cn } from "@/lib/utils";

export function StoreScopedHeader({
  store,
  title,
  backHref,
  backLabel = "Back to store",
  className,
}: {
  store: Pick<StorefrontStore, "name" | "slug" | "logo"> | null;
  title: string;
  backHref: string;
  backLabel?: string;
  className?: string;
}) {
  return (
    <header
      className={cn(
        "sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur",
        className,
      )}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          href={backHref}
          className="min-w-0 truncate text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          {backLabel}
        </Link>

        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-card">
            {store?.logo ? (
              <img
                src={store.logo}
                alt=""
                className="h-full w-full object-cover"
              />
            ) : (
              <Store className="h-4 w-4 text-muted-foreground" />
            )}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium leading-tight">
              {store?.name ?? title}
            </p>
            <p className="text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
              {store ? title : "Marketly store"}
            </p>
          </div>
        </div>

        <span className="hidden text-[10px] uppercase tracking-[0.16em] text-muted-foreground sm:block">
          Secured by Marketly
        </span>
      </div>
    </header>
  );
}
