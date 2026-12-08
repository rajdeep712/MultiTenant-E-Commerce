"use client";

import Link from "next/link";
import {
  Briefcase,
  Home,
  MapPin,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { formatAddress, type Address } from "@/lib/addresses";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

function AddressCardSkeleton() {
  return (
    <div className="rounded-xl border border-border p-4">
      <div className="flex items-start gap-3">
        <Skeleton className="mt-0.5 h-4 w-4 rounded-full" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-4/5" />
        </div>
      </div>
    </div>
  );
}

export function CheckoutAddressSection({
  addresses,
  selectedAddressId,
  loading,
  error,
  onSelect,
  onAdd,
  onEdit,
  onDelete,
  onRetry,
}: {
  addresses: Address[];
  selectedAddressId: string | null;
  loading: boolean;
  error: string | null;
  onSelect: (addressId: string) => void;
  onAdd: () => void;
  onEdit: (address: Address) => void;
  onDelete: (address: Address) => void;
  onRetry: () => void;
}) {
  return (
    <section
      id="delivery-address"
      tabIndex={-1}
      aria-labelledby="delivery-address-heading"
      className="scroll-mt-28 rounded-2xl border border-border bg-card outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-foreground font-mono text-[10px] text-background">
            01
          </span>
          <div>
            <h2
              id="delivery-address-heading"
              className="text-base font-medium tracking-tight"
            >
              Delivery address
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Choose where you would like this order delivered.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="hidden cursor-pointer text-muted-foreground sm:inline-flex"
          >
            <Link href="/account/addresses">Manage</Link>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onAdd}
            className="cursor-pointer gap-1.5"
          >
            <Plus className="h-3.5 w-3.5" />
            Add new
          </Button>
        </div>
      </div>

      <div className="p-5 sm:p-6">
        {loading ? (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <AddressCardSkeleton />
            <AddressCardSkeleton />
          </div>
        ) : error ? (
          <div className="rounded-xl border border-border bg-muted/30 p-5 text-center">
            <p className="text-sm text-muted-foreground">{error}</p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onRetry}
              className="mt-3 cursor-pointer gap-1.5"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Try again
            </Button>
          </div>
        ) : addresses.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-muted/20 p-8 text-center">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-background">
              <MapPin className="h-5 w-5 text-muted-foreground" />
            </div>
            <p className="mt-3 text-sm font-medium">No saved addresses</p>
            <p className="mx-auto mt-1 max-w-sm text-xs text-muted-foreground">
              Add a delivery address to continue. You can save more addresses
              for next time.
            </p>
            <Button
              type="button"
              size="sm"
              onClick={onAdd}
              className="mt-4 cursor-pointer gap-1.5"
            >
              <Plus className="h-3.5 w-3.5" />
              Add delivery address
            </Button>
          </div>
        ) : (
          <div
            role="radiogroup"
            aria-label="Choose a delivery address"
            className="grid grid-cols-1 gap-3 md:grid-cols-2"
          >
            {addresses.map((address) => {
              const selected = address.id === selectedAddressId;
              const TypeIcon = address.type === "WORK" ? Briefcase : Home;

              return (
                <div
                  key={address.id}
                  className={cn(
                    "relative rounded-xl border p-4 transition-colors",
                    selected
                      ? "border-foreground bg-foreground/[0.025]"
                      : "border-border hover:border-foreground/25",
                  )}
                >
                  <button
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => onSelect(address.id)}
                    className="flex w-full cursor-pointer items-start gap-3 pr-20 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                  >
                    <span
                      className={cn(
                        "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors",
                        selected ? "border-foreground" : "border-foreground/30",
                      )}
                    >
                      {selected && (
                        <span className="h-2 w-2 rounded-full bg-foreground" />
                      )}
                    </span>

                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-medium">
                          {address.name}
                        </span>
                        {address.isDefault && (
                          <span className="rounded-full bg-foreground px-2 py-0.5 text-[9px] font-medium uppercase tracking-wide text-background">
                            Default
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1 rounded-full border border-border px-2 py-0.5 text-[9px] uppercase tracking-wide text-muted-foreground">
                          <TypeIcon className="h-2.5 w-2.5" />
                          {address.type}
                        </span>
                      </span>
                      <span className="mt-1 block text-xs text-muted-foreground">
                        {address.phone}
                      </span>
                      <span className="mt-2 block text-sm leading-relaxed text-foreground/80">
                        {formatAddress(address)}
                      </span>
                    </span>
                  </button>

                  <div className="absolute right-1.5 top-1.5 flex items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() => onEdit(address)}
                      className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-foreground/5 hover:text-foreground"
                      aria-label={`Edit address for ${address.name}`}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(address)}
                      className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                      aria-label={`Delete address for ${address.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
