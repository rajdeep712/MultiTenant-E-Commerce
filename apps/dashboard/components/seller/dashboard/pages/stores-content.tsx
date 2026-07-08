"use client";

import { useState, useEffect } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Store, Plus } from "lucide-react";
import { StoresAddModal } from "./stores-add-modal";

interface MockStore {
  id: string;
  name: string;
  description: string;
  category: string;
  status: "active" | "pending" | "suspended";
}

const MOCK_STORES: MockStore[] = [
  { id: "1", name: "Jane's Fashion Store", description: "Trendy apparel & accessories", category: "Fashion & Apparel", status: "active" },
  { id: "2", name: "TechHub Electronics", description: "Gadgets and electronics", category: "Electronics", status: "active" },
];

const mockFetch = (delay = 1200): Promise<void> =>
  new Promise((r) => setTimeout(r, delay));

export function StoresContent() {
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [stores] = useState<MockStore[]>(MOCK_STORES);

  useEffect(() => {
    mockFetch().then(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="space-y-1.5">
            <Skeleton className="h-6 w-36" />
            <Skeleton className="h-4 w-56" />
          </div>
          <Skeleton className="h-9 w-28 rounded-lg" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="rounded-xl border border-border p-5 space-y-3">
              <div className="flex items-center gap-3">
                <Skeleton className="h-12 w-12 rounded-lg" />
                <div className="space-y-1.5 flex-1">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-3 w-24" />
                </div>
              </div>
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-3/4" />
              <div className="flex items-center gap-2 pt-1">
                <Skeleton className="h-5 w-16 rounded-full" />
                <Skeleton className="h-5 w-16 rounded-full" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-foreground">Your Stores</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Manage your stores and create new ones
          </p>
        </div>
        <Button onClick={() => setShowAddModal(true)} className="cursor-pointer">
          <Plus className="w-4 h-4 mr-1" />
          Add Store
        </Button>
      </div>

      {stores.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
            <Store className="w-7 h-7 text-muted-foreground" />
          </div>
          <h2 className="text-base font-medium text-foreground">No stores yet</h2>
          <p className="text-sm text-muted-foreground mt-1 max-w-sm">
            Create your first store to start selling products on Marketly.
          </p>
          <Button onClick={() => setShowAddModal(true)} className="mt-5 cursor-pointer">
            <Plus className="w-4 h-4 mr-1" />
            Create Your First Store
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {stores.map((store) => (
            <div
              key={store.id}
              className="rounded-xl border border-border p-5 hover:border-muted-foreground/30 transition-colors cursor-pointer bg-card"
            >
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                  <Store className="w-5 h-5 text-primary" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">{store.name}</p>
                  <p className="text-xs text-muted-foreground truncate">{store.category}</p>
                </div>
              </div>
              <p className="text-xs text-muted-foreground mt-3 line-clamp-2">{store.description}</p>
              <div className="flex items-center gap-2 mt-3">
                <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium ${
                  store.status === "active"
                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                    : store.status === "pending"
                    ? "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                    : "bg-red-500/10 text-red-600 dark:text-red-400"
                }`}>
                  {store.status.charAt(0).toUpperCase() + store.status.slice(1)}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      <StoresAddModal open={showAddModal} onOpenChange={setShowAddModal} />
    </div>
  );
}
