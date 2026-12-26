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
import useSWR from "swr";
import { api } from "@/lib/api";
import {
  dashboardStoreKey,
  fetchDashboard,
} from "@/lib/dashboard-cache";
import { downloadProductsCsv } from "@/lib/product-export";
import { ALLOWED_PAGE_SIZES } from "@/lib/pagination";
import { useDashboard } from "@/stores/dashboard-store";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import {
  useOptimisticMutation,
  type OptimisticPatch,
} from "@/lib/optimistic";
import {
  applyProductArchive,
  applyProductStatus,
  productCategoryPatch,
  productDeletePatch,
  productListParams,
  productTransitionsPatch,
  revalidateDashboardPathPatch,
} from "@/lib/product-cache";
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
  const runOptimisticMutation = useOptimisticMutation();

  const listParams = useMemo(
    () =>
      productListParams({
        page,
        limit,
        tab,
        search: debouncedSearch,
        categoryId: filterCategory,
        brand: filterBrand,
        minPrice: filterMinPrice,
        maxPrice: filterMaxPrice,
      }),
    [
      page,
      limit,
      tab,
      debouncedSearch,
      filterCategory,
      filterBrand,
      filterMinPrice,
      filterMaxPrice,
    ],
  );
  const listKey = activeStore
    ? dashboardStoreKey(activeStore, "/dashboard/products", listParams)
    : null;
  const {
    data,
    error: listError,
    isLoading: listLoading,
    mutate: mutateList,
  } = useSWR<ProductListPage>(listKey, () =>
    fetchDashboard<ProductListPage>("/dashboard/products", {
      storeId: activeStore,
      params: listParams,
    }),
  );
  const optionsKey = activeStore
    ? dashboardStoreKey(activeStore, "/dashboard/products/options")
    : null;
  const { data: optionsData } = useSWR<ProductOptions>(optionsKey, () =>
    fetchDashboard<ProductOptions>("/dashboard/products/options", {
      storeId: activeStore,
    }),
  );
  const options = optionsData ?? EMPTY_OPTIONS;
  const loading = Boolean(activeStore) && listLoading;
  const error = Boolean(listError) && !data;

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
  ]);

  const products = useMemo(() => data?.products ?? [], [data]);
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
    void mutateList();
  }, [mutateList]);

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
    if (
      !modal ||
      !activeStore ||
      actionTargets.length === 0 ||
      working
    ) {
      return;
    }
    if (modal === "delete" && confirmText !== "DELETE") return;
    if (
      modal === "archive" &&
      confirmText !== (isUnarchive ? "UNARCHIVE" : "ARCHIVE")
    ) {
      return;
    }
    const categoryOption =
      modal === "category"
        ? options.categories.find(
            (category) => category.id === selectedCategory,
          )
        : undefined;
    if (modal === "category" && !selectedCategory) {
      toast.error("Select a category first.");
      return;
    }

    const rows = products.filter((row) =>
      actionTargets.includes(row.id),
    );
    const invalidateOptions = () =>
      revalidateDashboardPathPatch(
        activeStore,
        "/dashboard/products/options",
      );
    const invalidateInventory = () =>
      revalidateDashboardPathPatch(
        activeStore,
        "/dashboard/inventory",
      );
    const invalidateDiscounts = () =>
      revalidateDashboardPathPatch(activeStore, "/dashboard/discounts");

    let request: () => Promise<unknown>;
    let patches: OptimisticPatch<any, unknown>[];

    if (modal === "delete") {
      request = async () => {
        await api.delete("/dashboard/products/bulk", {
          data: { ids: actionTargets },
        });
      };
      patches = [
        productDeletePatch(activeStore, rows),
        invalidateOptions(),
        invalidateInventory(),
        invalidateDiscounts(),
      ];
    } else if (modal === "archive") {
      const archived = !isUnarchive;
      request = async () => {
        await api.patch("/dashboard/products/bulk/archive", {
          ids: actionTargets,
          archived,
        });
      };
      patches = [
        productTransitionsPatch(
          activeStore,
          rows.map((previous) => ({
            previous,
            next: applyProductArchive(previous, archived),
            preserveSearch: true,
          })),
        ),
        invalidateDiscounts(),
      ];
    } else if (modal === "status") {
      request = async () => {
        await api.patch("/dashboard/products/bulk/status", {
          ids: actionTargets,
          status: selectedStatus,
        });
      };
      patches = [
        productTransitionsPatch(
          activeStore,
          rows.map((previous) => ({
            previous,
            next: applyProductStatus(previous, selectedStatus),
            preserveSearch: true,
          })),
        ),
        invalidateDiscounts(),
      ];
    } else {
      request = async () => {
        await api.patch("/dashboard/products/bulk/category", {
          ids: actionTargets,
          categoryId: selectedCategory,
        });
      };
      patches = [
        productCategoryPatch(activeStore, rows, {
          id: selectedCategory,
          name: categoryOption?.name ?? selectedCategory,
          parentName: categoryOption?.parentName ?? null,
        }),
        invalidateOptions(),
        invalidateInventory(),
        invalidateDiscounts(),
      ];
    }

    setWorking(true);

    try {
      await runOptimisticMutation<unknown, any>({ request, patches });

      if (modal === "delete") {
        toast.success(
          actionTargets.length === 1
            ? "Product deleted."
            : `${actionTargets.length} products deleted.`,
        );
      } else if (modal === "archive") {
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
        toast.success(
          actionTargets.length === 1
            ? "Product status updated."
            : `${actionTargets.length} product statuses updated.`,
        );
      } else {
        toast.success(
          actionTargets.length === 1
            ? "Product category updated."
            : `${actionTargets.length} product categories updated.`,
        );
      }

      closeModal();
      setSelected([]);
    } catch (actionError) {
      toast.error(
        getErrorMessage(actionError, "Could not update the selected products."),
      );
    } finally {
      setWorking(false);
    }
  }, [
    actionTargets,
    activeStore,
    closeModal,
    confirmText,
    isUnarchive,
    modal,
    options.categories,
    products,
    runOptimisticMutation,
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
