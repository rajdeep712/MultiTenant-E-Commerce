"use client";

import {
  createContext, useContext, useState, useMemo, useCallback,
  type ReactNode,
} from "react";
import {
  PRODUCTS, CATEGORIES,
  type ProductStatus,
} from "@/temp/seller-dashboard-data";

type ModalType = "delete" | "archive" | "status" | "category" | null;

interface ProductsContextValue {
  tab: string;
  setTab: (v: string) => void;
  search: string;
  setSearch: (v: string) => void;
  showFilters: boolean;
  setShowFilters: (v: boolean) => void;
  filterCategory: string;
  setFilterCategory: (v: string) => void;
  filterBrand: string;
  setFilterBrand: (v: string) => void;
  filterMinPrice: string;
  setFilterMinPrice: (v: string) => void;
  filterMaxPrice: string;
  setFilterMaxPrice: (v: string) => void;
  selected: string[];
  toggleAll: () => void;
  toggleOne: (id: string) => void;
  clearSelection: () => void;
  clearFilters: () => void;
  filtered: typeof PRODUCTS;
  modal: ModalType;
  setModal: (v: ModalType) => void;
  targetProductId: string | null;
  confirmText: string;
  setConfirmText: (v: string) => void;
  selectedStatus: ProductStatus;
  setSelectedStatus: (v: ProductStatus) => void;
  selectedCategory: string;
  setSelectedCategory: (v: string) => void;
  openRowModal: (type: ModalType, productId: string) => void;
  closeModal: () => void;
  handleConfirmAction: () => void;
  actionTargets: string[];
  actionCount: number;
  targetProduct: (typeof PRODUCTS)[number] | undefined;
  targetProductName: string | null;
  isUnarchive: boolean;
}

const ProductsContext = createContext<ProductsContextValue | null>(null);

export function ProductsProvider({ children }: { children: ReactNode }) {
  const [tab, setTab] = useState("all");
  const [search, setSearch] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [filterCategory, setFilterCategory] = useState("All");
  const [filterBrand, setFilterBrand] = useState("All");
  const [filterMinPrice, setFilterMinPrice] = useState("");
  const [filterMaxPrice, setFilterMaxPrice] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [modal, setModal] = useState<ModalType>(null);
  const [confirmText, setConfirmText] = useState("");
  const [selectedStatus, setSelectedStatus] = useState<ProductStatus>("Published");
  const [selectedCategory, setSelectedCategory] = useState("Electronics");
  const [targetProductId, setTargetProductId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    let list = PRODUCTS;
    if (tab !== "all") list = list.filter((p) => p.status === tab);
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.tags.some((t) => t.includes(q)),
      );
    }
    if (filterCategory !== "All")
      list = list.filter((p) => p.category === filterCategory);
    if (filterBrand !== "All")
      list = list.filter((p) => p.brand === filterBrand);
    if (filterMinPrice)
      list = list.filter((p) => p.price >= Number(filterMinPrice));
    if (filterMaxPrice)
      list = list.filter((p) => p.price <= Number(filterMaxPrice));
    return list;
  }, [tab, search, filterCategory, filterBrand, filterMinPrice, filterMaxPrice]);

  const toggleAll = useCallback(() => {
    setSelected((s) =>
      s.length === filtered.length ? [] : filtered.map((p) => p.id),
    );
  }, [filtered]);

  const toggleOne = useCallback((id: string) => {
    setSelected((s) =>
      s.includes(id) ? s.filter((x) => x !== id) : [...s, id],
    );
  }, []);

  const clearSelection = useCallback(() => {
    setSelected([]);
  }, []);

  const clearFilters = useCallback(() => {
    setFilterCategory("All");
    setFilterBrand("All");
    setFilterMinPrice("");
    setFilterMaxPrice("");
  }, []);

  const openRowModal = useCallback(
    (type: ModalType, productId: string) => {
      setTargetProductId(productId);
      setModal(type);
    },
    [],
  );

  const closeModal = useCallback(() => {
    setModal(null);
    setConfirmText("");
    setTargetProductId(null);
  }, []);

  const handleConfirmAction = useCallback(() => {
    setModal(null);
    setConfirmText("");
    setTargetProductId(null);
    if (!targetProductId) setSelected([]);
  }, [targetProductId]);

  const actionTargets = targetProductId ? [targetProductId] : selected;
  const actionCount = actionTargets.length;
  const targetProduct = targetProductId
    ? PRODUCTS.find((p) => p.id === targetProductId)
    : undefined;
  const targetProductName = targetProduct?.name ?? null;
  const isUnarchive = targetProduct?.status === "Archived";

  return (
    <ProductsContext.Provider
      value={{
        tab, setTab,
        search, setSearch,
        showFilters, setShowFilters,
        filterCategory, setFilterCategory,
        filterBrand, setFilterBrand,
        filterMinPrice, setFilterMinPrice,
        filterMaxPrice, setFilterMaxPrice,
        selected, toggleAll, toggleOne, clearSelection,
        clearFilters,
        filtered,
        modal, setModal,
        targetProductId,
        confirmText, setConfirmText,
        selectedStatus, setSelectedStatus,
        selectedCategory, setSelectedCategory,
        openRowModal, closeModal, handleConfirmAction,
        actionTargets, actionCount,
        targetProduct, targetProductName, isUnarchive,
      }}
    >
      {children}
    </ProductsContext.Provider>
  );
}

export function useProducts() {
  const ctx = useContext(ProductsContext);
  if (!ctx) throw new Error("useProducts must be used within ProductsProvider");
  return ctx;
}
