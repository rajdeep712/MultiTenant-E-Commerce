"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Briefcase,
  Check,
  Home,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import {
  formatAddress,
  type Address,
} from "@/lib/addresses";
import { MarketplaceNavigation } from "@/components/marketplace/marketplace-navigation";
import { AddressFormDialog } from "@/components/address/address-form-dialog";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

function AddressSkeleton() {
  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <div className="flex items-center justify-between gap-3">
        <Skeleton className="h-5 w-24" />
        <Skeleton className="h-5 w-16" />
      </div>
      <Skeleton className="mt-4 h-4 w-40" />
      <Skeleton className="mt-2 h-3 w-full" />
      <Skeleton className="mt-1.5 h-3 w-4/5" />
      <div className="mt-5 flex gap-2">
        <Skeleton className="h-8 w-24" />
        <Skeleton className="h-8 w-16" />
      </div>
    </div>
  );
}

export function AddressBookPage() {
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [needsSignIn, setNeedsSignIn] = useState(false);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState<Address | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Address | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [settingDefaultId, setSettingDefaultId] = useState<string | null>(null);

  const loadAddresses = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);

    try {
      const response = await api.get("/addresses");
      setAddresses(response.data.data || []);
      setLoadError(null);
      setNeedsSignIn(false);
    } catch (error: any) {
      if (error?.response?.status === 401) {
        setNeedsSignIn(true);
      } else {
        setLoadError(
          error?.response?.data?.message ||
            "Could not load your saved addresses.",
        );
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAddresses();
  }, [loadAddresses]);

  const sortedAddresses = useMemo(
    () =>
      [...addresses].sort(
        (a, b) => Number(b.isDefault) - Number(a.isDefault),
      ),
    [addresses],
  );

  const openAddDialog = () => {
    setEditingAddress(null);
    setDialogOpen(true);
  };

  const openEditDialog = (address: Address) => {
    setEditingAddress(address);
    setDialogOpen(true);
  };

  const handleSaved = (savedAddress: Address) => {
    setAddresses((previous) => {
      const withoutSaved = previous.filter(
        (address) => address.id !== savedAddress.id,
      );
      const nextAddresses = savedAddress.isDefault
        ? withoutSaved.map((address) => ({ ...address, isDefault: false }))
        : withoutSaved;

      return [...nextAddresses, savedAddress];
    });

    void loadAddresses(true);
  };

  const handleSetDefault = async (address: Address) => {
    setSettingDefaultId(address.id);

    try {
      const response = await api.patch(`/addresses/${address.id}/default`);
      if (!response.data.success) {
        toast.error(response.data.message || "Could not update default address.");
        return;
      }

      setAddresses((previous) =>
        previous.map((item) => ({
          ...item,
          isDefault: item.id === address.id,
        })),
      );
      toast.success("Default address updated.");
    } catch (error: any) {
      toast.error(
        error?.response?.data?.message ||
          "Could not update the default address.",
      );
    } finally {
      setSettingDefaultId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;

    setDeleting(true);

    try {
      const response = await api.delete(`/addresses/${deleteTarget.id}`);
      if (!response.data.success) {
        toast.error(response.data.message || "Could not delete the address.");
        return;
      }

      toast.success("Address deleted.");
      setDeleteTarget(null);
      await loadAddresses(true);
    } catch (error: any) {
      toast.error(
        error?.response?.data?.message || "Could not delete the address.",
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <MarketplaceNavigation />

      <main className="mx-auto max-w-5xl px-4 pb-16 pt-28 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
              Account
            </p>
            <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight">
              Saved addresses
            </h1>
            <p className="mt-2 max-w-xl text-sm text-muted-foreground">
              Add the places you deliver to most often. Your default address is
              selected automatically at checkout.
            </p>
          </div>

          <Button
            onClick={openAddDialog}
            className="h-10 cursor-pointer gap-2 px-5"
          >
            <Plus className="h-4 w-4" />
            Add address
          </Button>
        </div>

        {loading ? (
          <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2">
            <AddressSkeleton />
            <AddressSkeleton />
            <AddressSkeleton />
          </div>
        ) : needsSignIn ? (
          <div className="mt-10 rounded-2xl border border-border bg-card p-8 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-muted">
              <MapPin className="h-5 w-5 text-muted-foreground" />
            </div>
            <h2 className="mt-4 text-lg font-medium">Sign in to view addresses</h2>
            <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
              Your saved addresses are tied to your Marketly account.
            </p>
            <Button asChild className="mt-5 cursor-pointer">
              <Link href="/login">Sign in</Link>
            </Button>
          </div>
        ) : loadError ? (
          <div className="mt-10 rounded-2xl border border-border bg-card p-8 text-center">
            <h2 className="text-lg font-medium">Addresses could not be loaded</h2>
            <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
              {loadError}
            </p>
            <Button
              variant="outline"
              onClick={() => void loadAddresses()}
              className="mt-5 cursor-pointer"
            >
              Try again
            </Button>
          </div>
        ) : sortedAddresses.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-dashed border-border bg-card p-10 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-muted">
              <MapPin className="h-6 w-6 text-muted-foreground" />
            </div>
            <h2 className="mt-5 text-lg font-medium">No saved addresses yet</h2>
            <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
              Add your home, work or any other delivery address to make checkout
              faster.
            </p>
            <Button
              onClick={openAddDialog}
              className="mt-5 cursor-pointer gap-2"
            >
              <Plus className="h-4 w-4" />
              Add your first address
            </Button>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2">
            {sortedAddresses.map((address) => {
              const TypeIcon = address.type === "WORK" ? Briefcase : Home;

              return (
                <article
                  key={address.id}
                  className={cn(
                    "flex flex-col rounded-2xl border bg-card p-5 transition-colors",
                    address.isDefault
                      ? "border-foreground/25 shadow-sm"
                      : "border-border",
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-muted">
                        <TypeIcon className="h-4 w-4 text-muted-foreground" />
                      </span>
                      <span className="font-mono text-[10px] uppercase tracking-[0.15em] text-muted-foreground">
                        {address.type}
                      </span>
                    </div>

                    {address.isDefault && (
                      <span className="flex items-center gap-1 rounded-full bg-foreground px-2.5 py-1 text-[10px] font-medium text-background">
                        <Check className="h-3 w-3" />
                        Default
                      </span>
                    )}
                  </div>

                  <div className="mt-4">
                    <p className="text-sm font-medium">{address.name}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {address.phone}
                      {address.alternatePhone
                        ? ` · ${address.alternatePhone}`
                        : ""}
                    </p>
                    <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                      {formatAddress(address)}
                    </p>
                  </div>

                  <div className="mt-auto flex flex-wrap items-center gap-2 pt-5">
                    {!address.isDefault && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => void handleSetDefault(address)}
                        disabled={settingDefaultId === address.id}
                        className="cursor-pointer disabled:cursor-not-allowed"
                      >
                        {settingDefaultId === address.id ? (
                          <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Check className="mr-1.5 h-3.5 w-3.5" />
                        )}
                        Set default
                      </Button>
                    )}

                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => openEditDialog(address)}
                      className="cursor-pointer"
                    >
                      <Pencil className="mr-1.5 h-3.5 w-3.5" />
                      Edit
                    </Button>

                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setDeleteTarget(address)}
                      className="cursor-pointer text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                      Delete
                    </Button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      <AddressFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        initialAddress={editingAddress}
        onSaved={handleSaved}
      />

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this address?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget
                ? `"${deleteTarget.name}" at ${deleteTarget.area} will be removed from your saved addresses.`
                : "This address will be removed from your saved addresses."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              disabled={deleting}
              className="cursor-pointer disabled:cursor-not-allowed"
            >
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={(event) => {
                event.preventDefault();
                void handleDelete();
              }}
              disabled={deleting}
              className="cursor-pointer bg-destructive text-white hover:bg-destructive/90 disabled:cursor-not-allowed"
            >
              {deleting && (
                <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
              )}
              {deleting ? "Deleting..." : "Delete address"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
