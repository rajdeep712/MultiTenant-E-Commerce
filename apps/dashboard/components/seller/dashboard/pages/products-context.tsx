"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useMemo,
  useCallback,
  type ReactNode,
} from "react";
import axios from "axios";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { downloadProductsCsv } from "@/lib/product-export";
import { ALLOWED_PAGE_SIZES } from "@/lib/pagination";
import { useDashboard } from "@/stores/dashboard-store";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import type {
  ProductCategoryOption,
  ProductListPage,
  ProductListStatus,
  ProductOptions,
  ProductStatusCounts,
  ProductVariantRow,
} from "@/lib/dashboard-types";
import type { ProductStatusTab } from "./product-status";

type ModalType = "delete" | "archive" | "status" | "category" | null;

export type ProductSheetMode = "edit" | "preview";

export interface ProductSheetState {
  mode: ProductSheetMode;
  variantId: string;
}

const EMPTY_COUNTS: ProductStatusCounts = {
  all: 0,
  PUBLISHED: 0,
  DRAFT: 0,
  OUT_OF_STOCK: 0,
  ARCHIVED: 0,
};

const EMPTY_OPTIONS: ProductOptions = {
  categories: [],
  brands: [],
  store: null,
};

const getErrorMessage = (error: unknown, fallback: string) => {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.message;
    if (typeof message === "string" && message) return message;
  }
  return fallback;
};

interface ProductsContextValue {
  tab: ProductStatusTab;
  setTab: (value: ProductStatusTab) => void;
  search: string;
  setSearch: (value: string) => void;
  showFilters: boolean;
  setShowFilters: (value: boolean) => void;
  filterCategory: string;
  setFilterCategory: (value: string) => void;
  filterBrand: string;
  setFilterBrand: (value: string) => void;
  filterMinPrice: string;
  setFilterMinPrice: (value: string) => void;
  filterMaxPrice: string;
  setFilterMaxPrice: (value: string) => void;
  clearFilters: () => void;
  selected: string[];
  toggleAll: () => void;
  toggleOne: (id: string) => void;
  clearSelection: () => void;
  products: ProductVariantRow[];
  counts: ProductStatusCounts;
  categories: ProductCategoryOption[];
  brands: string[];
  loading: boolean;
  error: boolean;
  retry: () => void;
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  setPage: (page: number) => void;
  setLimit: (limit: number) => void;
  modal: ModalType;
  setModal: (value: ModalType) => void;
  openRowModal: (type: ModalType, productId: string) => void;
  openBulkModal: (type: ModalType) => void;
  targetProductId: string | null;
  confirmText: string;
  setConfirmText: (value: string) => void;
  selectedStatus: ProductListStatus;
  setSelectedStatus: (value: ProductListStatus) => void;
  selectedCategory: string;
  setSelectedCategory: (value: string) => void;
  closeModal: () => void;
  handleConfirmAction: () => Promise<void>;
  actionTargets: string[];
  actionCount: number;
  targetProduct: ProductVariantRow | undefined;
  targetProductName: string | null;
  isUnarchive: boolean;
  working: boolean;
  sheet: ProductSheetState | null;
  openSheet: (mode: ProductSheetMode, variantId: string) => void;
  closeSheet: () => void;
  exporting: boolean;
  handleExport: () => Promise<void>;
}

const ProductsContext = createContext<ProductsContextValue | null>(null);

export function ProductsProvider({ children }: { children: ReactNode }) {
  const activeStore = useDashboard((state) => state.activeStore);
  const [tab, setTab] = useState<ProductStatusTab>("all");
  const [search, setSearch] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [filterCategory, setFilterCategory] = useState("All");
  const [filterBrand, setFilterBrand] = useState("All");
  const [filterMinPrice, setFilterMinPrice] = useState("");
  const [filterMaxPrice, setFilterMaxPrice] = useState("");
  const [page, setPageState] = useState(1);
  const [limit, setLimitState] = useState(10);
  const [selected, setSelected] = useState<string[]>([]);
  const [data, setData] = useState<ProductListPage | null>(null);
  const [options, setOptions] = useState<ProductOptions>(EMPTY_OPTIONS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [optionsRefreshKey, setOptionsRefreshKey] = useState(0);
  const [modal, setModalState] = useState<ModalType>(null);
  const [confirmText, setConfirmText] = useState("");
  const [selectedStatus, setSelectedStatus] =
    useState<ProductListStatus>("PUBLISHED");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [targetProductId, setTargetProductId] = useState<string | null>(null);
  const [working, setWorking] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [sheet, setSheet] = useState<ProductSheetState | null>(null);

  const openSheet = useCallback(
    (mode: ProductSheetMode, variantId: string) =>
      setSheet({ mode, variantId }),
    [],
  );

  const closeSheet = useCallback(() => setSheet(null), []);

  const debouncedSearch = useDebouncedValue(search.trim(), 350);

  useEffect(() => {
    if (!activeStore) {
      setData(null);
      setLoading(false);
      setError(false);
      return;
    }

    let active = true;
    setLoading(true);
    setError(false);

    api
      .get("/dashboard/products", {
        params: {
          page,
          limit,
          ...(tab !== "all" ? { status: tab } : {}),
          ...(debouncedSearch ? { search: debouncedSearch } : {}),
          ...(filterCategory !== "All"
            ? { categoryId: filterCategory }
            : {}),
          ...(filterBrand !== "All" ? { brand: filterBrand } : {}),
          ...(filterMinPrice ? { minPrice: Number(filterMinPrice) } : {}),
          ...(filterMaxPrice ? { maxPrice: Number(filterMaxPrice) } : {}),
        },
      })
      .then((res) => {
        if (!active) return;
        const next = res.data.data as ProductListPage;
        if (next.total > 0 && page > next.totalPages) {
          setPageState(next.totalPages);
          return;
        }
        setData(next);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setError(true);
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [
    activeStore,
    page,
    limit,
    tab,
    debouncedSearch,
    filterCategory,
    filterBrand,
    filterMinPrice,
    filterMaxPrice,
    refreshKey,
  ]);

  useEffect(() => {
    if (!activeStore) {
      setOptions(EMPTY_OPTIONS);
      return;
    }

    let active = true;

    api
      .get("/dashboard/products/options")
      .then((res) => {
        if (!active) return;
        setOptions(res.data.data as ProductOptions);
      })
      .catch(() => {
        if (!active) return;
        setOptions(EMPTY_OPTIONS);
      });

    return () => {
      active = false;
    };
  }, [activeStore, optionsRefreshKey]);

  useEffect(() => {
    setPageState(1);
  }, [
    activeStore,
    tab,
    debouncedSearch,
    filterCategory,
    filterBrand,
    filterMinPrice,
    filterMaxPrice,
  ]);

  useEffect(() => {
    setSelected([]);
  }, [
    activeStore,
    page,
    limit,
    tab,
    debouncedSearch,
    filterCategory,
    filterBrand,
    filterMinPrice,
    filterMaxPrice,
    refreshKey,
  ]);

  const products = data?.products ?? [];
  const counts = data?.counts ?? EMPTY_COUNTS;
  const total = data?.total ?? 0;
  const totalPages = data?.totalPages ?? 0;

  const setTabValue = useCallback((value: ProductStatusTab) => {
    setTab(value);
  }, []);

  const setPage = useCallback((next: number) => {
    setPageState(Math.max(1, next));
  }, []);

  const setLimit = useCallback((next: number) => {
    setLimitState(ALLOWED_PAGE_SIZES.includes(next) ? next : 10);
    setPageState(1);
  }, []);

  const retry = useCallback(() => {
    setRefreshKey((key) => key + 1);
  }, []);

  const toggleAll = useCallback(() => {
    setSelected((current) =>
      current.length === products.length ? [] : products.map((p) => p.id),
    );
  }, [products]);

  const toggleOne = useCallback((id: string) => {
    setSelected((current) =>
      current.includes(id)
        ? current.filter((value) => value !== id)
        : [...current, id],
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

  const handleExport = useCallback(async () => {
    if (exporting) return;
    setExporting(true);

    try {
      const params =
        selected.length > 0
          ? { ids: selected.join(",") }
          : {
              ...(tab !== "all" ? { status: tab } : {}),
              ...(search.trim() ? { search: search.trim() } : {}),
              ...(filterCategory !== "All"
                ? { categoryId: filterCategory }
                : {}),
              ...(filterBrand !== "All" ? { brand: filterBrand } : {}),
              ...(filterMinPrice ? { minPrice: Number(filterMinPrice) } : {}),
              ...(filterMaxPrice ? { maxPrice: Number(filterMaxPrice) } : {}),
            };

      const count = await downloadProductsCsv(params);

      if (count === 0) {
        toast.info("There are no products to export.");
        return;
      }

      toast.success(
        `Exported ${count.toLocaleString("en-IN")} product${count === 1 ? "" : "s"} to CSV.`,
      );
    } catch (exportError) {
      toast.error(
        getErrorMessage(exportError, "Could not export the products. Try again."),
      );
    } finally {
      setExporting(false);
    }
  }, [
    exporting,
    selected,
    tab,
    search,
    filterCategory,
    filterBrand,
    filterMinPrice,
    filterMaxPrice,
  ]);

  const targetProduct = useMemo(
    () =>
      targetProductId
        ? products.find((product) => product.id === targetProductId)
        : undefined,
    [products, targetProductId],
  );

  const openRowModal = useCallback(
    (type: ModalType, productId: string) => {
      const product = products.find((row) => row.id === productId);
      setTargetProductId(productId);
      setConfirmText("");
      if (type === "status" && product) setSelectedStatus(product.status);
      if (type === "category" && product) {
        setSelectedCategory(product.categoryId);
      }
      setModalState(type);
    },
    [products],
  );

  const openBulkModal = useCallback(
    (type: ModalType) => {
      setTargetProductId(null);
      setConfirmText("");
      if (type === "category" && selected.length === 1) {
        const product = products.find((row) => row.id === selected[0]);
        if (product) setSelectedCategory(product.categoryId);
      }
      setModalState(type);
    },
    [products, selected],
  );

  const closeModal = useCallback(() => {
    setModalState(null);
    setConfirmText("");
    setTargetProductId(null);
  }, []);

  const actionTargets = targetProductId ? [targetProductId] : selected;
  const actionCount = actionTargets.length;
  const targetProductName = targetProduct?.name ?? null;

  const isUnarchive = useMemo(() => {
    if (targetProduct) return targetProduct.status === "ARCHIVED";
    if (selected.length === 0) return false;
    return selected.every(
      (id) =>
        products.find((product) => product.id === id)?.status === "ARCHIVED",
    );
  }, [products, selected, targetProduct]);

  const handleConfirmAction = useCallback(async () => {
    if (!modal || actionTargets.length === 0 || working) return;
    if (modal === "delete" && confirmText !== "DELETE") return;
    if (
      modal === "archive" &&
      confirmText !== (isUnarchive ? "UNARCHIVE" : "ARCHIVE")
    ) {
      return;
    }

    setWorking(true);

    try {
      if (modal === "delete") {
        await api.delete("/dashboard/products/bulk", {
          data: { ids: actionTargets },
        });
        toast.success(
          actionTargets.length === 1
            ? "Product deleted."
            : `${actionTargets.length} products deleted.`,
        );
      } else if (modal === "archive") {
        await api.patch("/dashboard/products/bulk/archive", {
          ids: actionTargets,
          archived: !isUnarchive,
        });
        toast.success(
          isUnarchive
            ? actionTargets.length === 1
              ? "Product unarchived."
              : `${actionTargets.length} products unarchived.`
            : actionTargets.length === 1
              ? "Product archived."
              : `${actionTargets.length} products archived.`,
        );
      } else if (modal === "status") {
        await api.patch("/dashboard/products/bulk/status", {
          ids: actionTargets,
          status: selectedStatus,
        });
        toast.success(
          actionTargets.length === 1
            ? "Product status updated."
            : `${actionTargets.length} product statuses updated.`,
        );
      } else if (modal === "category") {
        if (!selectedCategory) {
          toast.error("Select a category first.");
          return;
        }
        await api.patch("/dashboard/products/bulk/category", {
          ids: actionTargets,
          categoryId: selectedCategory,
        });
        toast.success(
          actionTargets.length === 1
            ? "Product category updated."
            : `${actionTargets.length} product categories updated.`,
        );
        setOptionsRefreshKey((key) => key + 1);
      }

      closeModal();
      setSelected([]);
      setRefreshKey((key) => key + 1);
    } catch (actionError) {
      toast.error(
        getErrorMessage(actionError, "Could not update the selected products."),
      );
    } finally {
      setWorking(false);
    }
  }, [
    actionTargets,
    closeModal,
    confirmText,
    isUnarchive,
    modal,
    selectedCategory,
    selectedStatus,
    working,
  ]);

  return (
    <ProductsContext.Provider
      value={{
        tab,
        setTab: setTabValue,
        search,
        setSearch,
        showFilters,
        setShowFilters,
        filterCategory,
        setFilterCategory,
        filterBrand,
        setFilterBrand,
        filterMinPrice,
        setFilterMinPrice,
        filterMaxPrice,
        setFilterMaxPrice,
        clearFilters,
        selected,
        toggleAll,
        toggleOne,
        clearSelection,
        products,
        counts,
        categories: options.categories,
        brands: options.brands,
        loading,
        error,
        retry,
        page,
        limit,
        total,
        totalPages,
        setPage,
        setLimit,
        modal,
        setModal: setModalState,
        openRowModal,
        openBulkModal,
        targetProductId,
        confirmText,
        setConfirmText,
        selectedStatus,
        setSelectedStatus,
        selectedCategory,
        setSelectedCategory,
        closeModal,
        handleConfirmAction,
        actionTargets,
        actionCount,
        targetProduct,
        targetProductName,
        isUnarchive,
        working,
        sheet,
        openSheet,
        closeSheet,
        exporting,
        handleExport,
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
