"use client";

import { AlertCircle, Loader2, ShoppingBag } from "lucide-react";

import { Skeleton } from "@/components/ui/skeleton";

/**
 * Shared loading, empty and error states for the storefront pages. Used by the
 * Pulse and the Aether template views.
 */

export function StorefrontPageSkeleton({ count = 8 }: { count?: number }) {
  return (
    <main className="mx-auto max-w-7xl px-6 py-10">
      <div className="flex items-center gap-2 text-xs font-medium text-gray-500">
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
        Loading products…
      </div>

      <Skeleton className="mt-5 h-8 w-56 rounded-lg" />
      <Skeleton className="mt-3 h-4 w-80 max-w-full rounded-md" />

      <div className="mt-8 flex flex-wrap gap-2">
        {Array.from({ length: 5 }).map((_, index) => (
          <Skeleton key={index} className="h-8 w-24 rounded-full" />
        ))}
      </div>

      <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: count }).map((_, index) => (
          <div
            key={index}
            className="overflow-hidden rounded-2xl border border-gray-200 bg-white"
          >
            <Skeleton className="aspect-square w-full rounded-none" />
            <div className="space-y-2 p-4">
              <Skeleton className="h-3 w-20 rounded-md" />
              <Skeleton className="h-4 w-full rounded-md" />
              <Skeleton className="h-4 w-2/3 rounded-md" />
              <div className="flex items-center justify-between pt-2">
                <Skeleton className="h-5 w-16 rounded-md" />
                <Skeleton className="h-8 w-8 rounded-full" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}

export function StorefrontState({
  title,
  description,
  actionLabel,
  onAction,
  tone = "neutral",
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  tone?: "neutral" | "error" | "empty";
}) {
  const Icon =
    tone === "error" ? AlertCircle : tone === "empty" ? ShoppingBag : null;

  return (
    <main className="mx-auto flex max-w-3xl flex-col items-center justify-center px-6 py-24 text-center">
      {Icon && (
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-gray-100">
          <Icon className="h-6 w-6 text-gray-400" />
        </div>
      )}
      <h2 className="text-lg font-semibold text-gray-900">{title}</h2>
      <p className="mt-1.5 max-w-md text-sm text-gray-500">{description}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-5 cursor-pointer rounded-full bg-gray-900 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-gray-800"
        >
          {actionLabel}
        </button>
      )}
    </main>
  );
}
