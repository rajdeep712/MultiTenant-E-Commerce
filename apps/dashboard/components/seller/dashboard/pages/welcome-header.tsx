"use client";

import Link from "next/link";
import { Plus, ExternalLink } from "lucide-react";
import { useAuthStore } from "@/stores/auth-store";

export function WelcomeHeader() {
  const user = useAuthStore((s) => s.user);
  const name = user?.name || "there";

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 className="text-xl font-bold text-foreground md:text-2xl">
          Welcome back, {name} 👋
        </h1>
        <p className="text-sm text-muted-foreground">
          Here&apos;s what&apos;s happening with your store today.
        </p>
      </div>
      <div className="flex gap-2">
        <Link
          href="/products/new"
          className="flex items-center gap-1.5 rounded-full bg-foreground px-4 py-2 text-xs font-semibold text-background transition hover:opacity-90"
        >
          <Plus className="h-3.5 w-3.5" /> Add Product
        </Link>
        <Link
          href="/storefront"
          className="flex items-center gap-1.5 rounded-full border border-border px-4 py-2 text-xs font-medium text-foreground transition hover:bg-muted"
        >
          <ExternalLink className="h-3.5 w-3.5" /> View Store
        </Link>
      </div>
    </div>
  );
}
