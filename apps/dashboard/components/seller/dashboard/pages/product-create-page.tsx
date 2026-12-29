"use client";

import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import axios from "axios";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  Boxes,
  Check,
  ChevronDown,
  Copy,
  Eye,
  FileText,
  Globe,
  GripVertical,
  Image as ImageIcon,
  Layers,
  Loader2,
  Package,
  Plus,
  RefreshCw,
  Save,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Tag,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  DragDropContext,
  Droppable,
  Draggable,
  type DropResult,
} from "@hello-pangea/dnd";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { api } from "@/lib/api";
import {
  dashboardStoreKey,
  fetchDashboard,
} from "@/lib/dashboard-cache";
import { useOptimisticMutation } from "@/lib/optimistic";
import { revalidateDashboardPathPatch } from "@/lib/product-cache";
import {
  buildProductMetaTitle,
  productMetaTitleSuffix,
  stripProductMetaTitleSuffix,
} from "@/lib/seo";
import { useDashboard } from "@/stores/dashboard-store";
import { useUploadProgress } from "@/stores/upload-progress-store";
import type {
  ProductCategoryOption,
  ProductGroupDetail,
  ProductOptions,
} from "@/lib/dashboard-types";
import {
  generateSlug,
  getVariantPresets,
} from "@/temp/seller-dashboard-data";
import {
  ProductSizeChartSection,
  emptyProductSizeConfig,
  isSizeVariantType,
  type ProductSizeConfigValue,
} from "@/components/seller/dashboard/size-chart/product-size-chart-section";
import {
  deriveStockStatus,
  stockStatusLabel,
  stockStatusTone,
} from "@/lib/stock-status";

/* ─────────────────────────── types ─────────────────────────── */

type ReturnPeriod = 0 | 7 | 14;
type StockStatus = "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK";

interface ImageItem {
  id: string;
  preview: string;
  file?: File;
  isCover: boolean;
}

interface SpecRow {
  id: string;
  key: string;
  value: string;
}

interface SpecSection {
  id: string;
  name: string;
  rows: SpecRow[];
}

type VariantSizeState = {
  label: string;
  quantity: number;
  lowStockThreshold: number;
  sellingPrice: number;
  actualPrice: number;
};

interface VariantState {
  id: string;
  variantType: string;
  variantValue: string;
  actualPrice: number;
  sellingPrice: number;
  returnPeriodDays: ReturnPeriod;
  specifications: SpecSection[];
  variantStatus: StockStatus;
  quantity: number;
  lowStockThreshold: number;
  samePriceForSizes: boolean;
  nestedSizeEnabled: boolean;
  sizes: VariantSizeState[];
  images: ImageItem[];
}

interface KeyValueRow {
  id: string;
  key: string;
  value: string;
}

interface FormState {
  title: string;
  description: string;
  brand: string;
  categoryId: string;
  tags: string[];
  shippingWeight: string;
  seoTitle: string;
  seoDescription: string;
  hasVariants: boolean;
  status: "DRAFT" | "PUBLISHED";
  manufacturer: KeyValueRow[];
  warranty: KeyValueRow[];
  variantType: string;
  singleVariant: VariantState;
  variants: VariantState[];
  sizeConfig: ProductSizeConfigValue;
}

/* ─────────────────────────── helpers ─────────────────────────── */

const cn = (...values: Array<string | false | null | undefined>) =>
  values.filter(Boolean).join(" ");

const uid = () => Math.random().toString(36).slice(2, 10);

const money = (value: number) => value.toLocaleString("en-IN");

const inputClass =
  "w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground outline-none transition placeholder:text-muted-foreground/70 focus:border-accent focus:ring-2 focus:ring-accent/15 disabled:cursor-not-allowed";

function emptySpecSection(): SpecSection {
  return { id: uid(), name: "General", rows: [] };
}

function createVariant(overrides: Partial<VariantState> = {}): VariantState {
  return {
    id: uid(),
    variantType: "",
    variantValue: "",
    actualPrice: 0,
    sellingPrice: 0,
    returnPeriodDays: 7,
    specifications: [emptySpecSection()],
    variantStatus: "IN_STOCK",
    quantity: 0,
    lowStockThreshold: 5,
    samePriceForSizes: true,
    nestedSizeEnabled: false,
    sizes: [],
    images: [],
    ...overrides,
  };
}

function cloneVariant(source: VariantState, variantType: string): VariantState {
  return {
    ...source,
    id: uid(),
    variantType,
    variantValue: "",
    nestedSizeEnabled: Boolean(
      source.nestedSizeEnabled && !isSizeVariantType(variantType),
    ),
    sizes: source.sizes.map((entry) => ({ ...entry })),
    specifications: source.specifications.map((section) => ({
      id: uid(),
      name: section.name,
      rows: section.rows.map((row) => ({ ...row, id: uid() })),
    })),
    images: source.images.map((image) => ({
      ...image,
      id: uid(),
      isCover: false,
    })),
  };
}

const normalizeCover = (images: ImageItem[]) =>
  images.map((image, index) => ({ ...image, isCover: index === 0 }));

const manufacturerRows: KeyValueRow[] = [
  { id: uid(), key: "Generic Name", value: "" },
  { id: uid(), key: "Country of Origin", value: "" },
  { id: uid(), key: "", value: "" },
];

const warrantyRows: KeyValueRow[] = [
  { id: uid(), key: "Warranty Summary", value: "" },
  { id: uid(), key: "", value: "" },
];

const MANUFACTURER_PRESETS = [
  "Generic Name",
  "Country of Origin",
  "Name and address of the Manufacturer",
  "Name and address of the Packer",
  "Name and address of the Importer",
];

const manufacturerRowsFrom = (
  value: Record<string, Record<string, string>>,
): KeyValueRow[] => {
  const rows: KeyValueRow[] = [];
  for (const entry of Object.values(value ?? {})) {
    for (const [key, item] of Object.entries(entry ?? {})) {
      rows.push({ id: uid(), key, value: item });
    }
  }
  return rows.length > 0 ? [...rows, { id: uid(), key: "", value: "" }] : manufacturerRows;
};

const warrantyRowsFrom = (value: Record<string, string>): KeyValueRow[] => {
  const rows = Object.entries(value ?? {}).map(([key, item]) => ({
    id: uid(),
    key,
    value: item,
  }));
  return rows.length > 0 ? [...rows, { id: uid(), key: "", value: "" }] : warrantyRows;
};

const WARRANTY_PRESETS = [
  "Warranty Summary",
  "Covered in Warranty",
  "Not Covered in Warranty",
  "Warranty Service Type",
];

const initialForm: FormState = {
  title: "",
  description: "",
  brand: "",
  categoryId: "",
  tags: [],
  shippingWeight: "",
  seoTitle: "",
  seoDescription: "",
  hasVariants: false,
  status: "DRAFT",
  manufacturer: manufacturerRows,
  warranty: warrantyRows,
  variantType: "",
  singleVariant: createVariant(),
  variants: [],
  sizeConfig: { ...emptyProductSizeConfig },
};

const getErrorMessage = (error: unknown, fallback: string) => {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.message;
    if (typeof message === "string" && message) return message;
  }
  return fallback;
};

/* ─────────────────────────── page ─────────────────────────── */

const EMPTY_PRODUCT_OPTIONS: ProductOptions = {
  categories: [],
  brands: [],
  popularBrands: [],
  store: null,
};

export function ProductCreatePage() {
  const router = useRouter();
  const activeStore = useDashboard((state) => state.activeStore);
  const runOptimisticMutation = useOptimisticMutation();

  const [form, setForm] = useState<FormState>(initialForm);
  const [saving, setSaving] = useState<"DRAFT" | "PUBLISHED" | null>(null);
  const [tagInput, setTagInput] = useState("");
  const [customType, setCustomType] = useState("");
  const [activeVariantIdx, setActiveVariantIdx] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [targetGroupId, setTargetGroupId] = useState<string | null>(null);
  const [groupTitle, setGroupTitle] = useState<string | null>(null);
  const [topActionsVisible, setTopActionsVisible] = useState(true);
  const [bottomActionsVisible, setBottomActionsVisible] = useState(false);
  const topActionsRef = useRef<HTMLDivElement | null>(null);
  const bottomActionsRef = useRef<HTMLDivElement | null>(null);
  const loadedGroupIdRef = useRef<string | null>(null);
  const groupErrorShownRef = useRef(false);

  const optionsKey = activeStore
    ? dashboardStoreKey(activeStore, "/dashboard/products/options")
    : null;
  const {
    data: optionsData,
    error: optionsRequestError,
    isLoading: optionsRequestLoading,
    mutate: mutateOptions,
  } = useSWR<ProductOptions>(optionsKey, () =>
    fetchDashboard<ProductOptions>("/dashboard/products/options", {
      storeId: activeStore,
    }),
  );
  const options = optionsData ?? EMPTY_PRODUCT_OPTIONS;
  const optionsLoading =
    !optionsKey || (optionsRequestLoading && !optionsData);
  const optionsError = Boolean(optionsRequestError) && !optionsData;

  const groupKey =
    activeStore && targetGroupId
      ? dashboardStoreKey(
          activeStore,
          `/dashboard/products/groups/${targetGroupId}`,
        )
      : null;
  const {
    data: duplicatedGroup,
    error: duplicatedGroupError,
  } = useSWR<ProductGroupDetail>(groupKey, () =>
    fetchDashboard<ProductGroupDetail>(
      `/dashboard/products/groups/${targetGroupId}`,
      { storeId: activeStore },
    ),
  );

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const visible = entry.isIntersecting;
          if (entry.target === topActionsRef.current) {
            setTopActionsVisible(visible);
          } else if (entry.target === bottomActionsRef.current) {
            setBottomActionsVisible(visible);
          }
        }
      },
      { threshold: 0.1 },
    );
    if (topActionsRef.current) observer.observe(topActionsRef.current);
    if (bottomActionsRef.current) observer.observe(bottomActionsRef.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("groupId");
    if (id) setTargetGroupId(id);
  }, []);

  useEffect(() => {
    if (!duplicatedGroup || !targetGroupId) return;
    if (loadedGroupIdRef.current === targetGroupId) return;
    loadedGroupIdRef.current = targetGroupId;

    const copiedConfig = duplicatedGroup.sizeConfig;
    setGroupTitle(duplicatedGroup.title);
    setForm((current) => ({
      ...current,
      title: duplicatedGroup.title,
      brand: duplicatedGroup.brand,
      categoryId: duplicatedGroup.categoryId,
      description: duplicatedGroup.description,
      shippingWeight: String(duplicatedGroup.shippingWeight),
      tags: duplicatedGroup.tags ?? [],
      seoTitle: stripProductMetaTitleSuffix(
        duplicatedGroup.seoTitle,
        options.store?.name,
      ),
      seoDescription: duplicatedGroup.seoDescription,
      manufacturer: manufacturerRowsFrom(duplicatedGroup.manufacturer),
      warranty: warrantyRowsFrom(duplicatedGroup.warranty),
      hasVariants: true,
      variantType: duplicatedGroup.variantType || current.variantType,
      variants: [
        createVariant({
          variantType: duplicatedGroup.variantType || "",
          nestedSizeEnabled: Boolean(
            copiedConfig?.nestedSizeEnabled &&
              !isSizeVariantType(duplicatedGroup.variantType),
          ),
        }),
      ],
      sizeConfig: copiedConfig
        ? {
            useSizeChart: copiedConfig.useSizeChart,
            chartId: copiedConfig.chartId ?? "",
            selectedSizes: copiedConfig.selectedSizes ?? [],
            subtype: copiedConfig.subtype ?? "",
          }
        : { ...emptyProductSizeConfig },
    }));
    setActiveVariantIdx(0);
  }, [duplicatedGroup, options.store?.name, targetGroupId]);

  useEffect(() => {
    if (!duplicatedGroupError || groupErrorShownRef.current) return;
    groupErrorShownRef.current = true;
    toast.error("Could not load the product group.");
  }, [duplicatedGroupError]);

  const update = (patch: Partial<FormState>) =>
    setForm((current) => ({ ...current, ...patch }));

  const updateSingle = (patch: Partial<VariantState>) =>
    setForm((current) => ({
      ...current,
      singleVariant: { ...current.singleVariant, ...patch },
    }));

  const updateVariant = (index: number, patch: Partial<VariantState>) =>
    setForm((current) => ({
      ...current,
      variants: current.variants.map((variant, i) =>
        i === index ? { ...variant, ...patch } : variant,
      ),
    }));

  const updateSizeConfig = (patch: Partial<ProductSizeConfigValue>) =>
    setForm((current) => ({
      ...current,
      sizeConfig: { ...current.sizeConfig, ...patch },
    }));

  const handleCategoryChange = (categoryId: string) => {
    setForm((current) => ({
      ...current,
      categoryId,
      sizeConfig: { ...emptyProductSizeConfig },
      singleVariant: {
        ...current.singleVariant,
        nestedSizeEnabled: false,
        sizes: [],
      },
      variants: current.variants.map((variant) => ({
        ...variant,
        nestedSizeEnabled: false,
        sizes: [],
      })),
    }));
  };

  const brandOptions = useMemo(() => {
    const seen = new Set<string>();
    const values = [
      ...(options.popularBrands ?? []),
      ...options.brands,
      ...(form.brand.trim() ? [form.brand.trim()] : []),
    ];
    return values
      .filter((brand) => {
        const key = brand.trim().toLowerCase();
        if (!key || seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .map((brand) => ({ value: brand, label: brand }));
  }, [options.popularBrands, options.brands, form.brand]);

  const selectedSizesKey = form.sizeConfig.selectedSizes.join("|");
  const nestedFlagsKey = [form.singleVariant, ...form.variants]
    .map((variant) => (variant.nestedSizeEnabled ? "1" : "0"))
    .join("|");

  useEffect(() => {
    setForm((current) => {
      const labels = current.sizeConfig.selectedSizes;
      let changed = false;

      const syncVariant = (variant: VariantState): VariantState => {
        const active = Boolean(
          current.sizeConfig.useSizeChart &&
            variant.nestedSizeEnabled &&
            !isSizeVariantType(current.variantType || variant.variantType),
        );
        if (!active) {
          if (variant.sizes.length === 0) return variant;
          changed = true;
          return { ...variant, sizes: [] };
        }
        const existing = new Map(
          variant.sizes.map((entry) => [entry.label, entry]),
        );
        const sizes = labels.map((label) => {
          const previous = existing.get(label);
          return previous
            ? { ...previous, label }
            : {
                label,
                quantity: 0,
                lowStockThreshold: Number(variant.lowStockThreshold) || 0,
                sellingPrice: Number(variant.sellingPrice) || 0,
                actualPrice: Number(variant.actualPrice) || 0,
              };
        });
        const quantity = sizes.reduce(
          (sum, entry) => sum + (Number(entry.quantity) || 0),
          0,
        );
        const same =
          quantity === variant.quantity &&
          sizes.length === variant.sizes.length &&
          sizes.every((entry, index) => {
            const previous = variant.sizes[index];
            return (
              previous &&
              previous.label === entry.label &&
              previous.quantity === entry.quantity &&
              previous.lowStockThreshold === entry.lowStockThreshold
            );
          });
        if (same) return variant;
        changed = true;
        return { ...variant, sizes, quantity };
      };

      const singleVariant = syncVariant(current.singleVariant);
      const variants = current.variants.map(syncVariant);
      if (!changed) return current;
      return { ...current, singleVariant, variants };
    });
  }, [selectedSizesKey, nestedFlagsKey]);

  const categoryGroups = useMemo(() => {
    const groups = new Map<string, ProductCategoryOption[]>();
    for (const category of options.categories) {
      if (category.type !== "LEAF") continue;
      const key = category.parentName ?? "Other";
      const list = groups.get(key) ?? [];
      list.push(category);
      groups.set(key, list);
    }
    return Array.from(groups.entries()).map(([name, items]) => ({
      name,
      items,
    }));
  }, [options.categories]);

  const selectedCategory = useMemo(
    () => options.categories.find((category) => category.id === form.categoryId),
    [options.categories, form.categoryId],
  );

  const categoryLabel = selectedCategory
    ? `${selectedCategory.parentName ? `${selectedCategory.parentName} › ` : ""}${selectedCategory.name}`
    : "";

  const presets = useMemo(
    () => getVariantPresets(selectedCategory?.parentName ?? undefined),
    [selectedCategory?.parentName],
  );

  const slug = useMemo(() => generateSlug(form.title), [form.title]);

  const activeVariant = form.hasVariants
    ? form.variants[activeVariantIdx] ?? form.variants[0]
    : form.singleVariant;

  const discount =
    activeVariant && activeVariant.actualPrice > activeVariant.sellingPrice
      ? Math.round(
          (1 - activeVariant.sellingPrice / activeVariant.actualPrice) * 100,
        )
      : 0;

  const addTag = () => {
    const value = tagInput.trim();
    if (!value || form.tags.includes(value)) return;
    update({ tags: [...form.tags, value] });
    setTagInput("");
  };

  const addVariant = (type: string) => {
    setForm((current) => {
      const source =
        current.variants[current.variants.length - 1] ??
        (current.singleVariant.variantValue ||
        current.singleVariant.sellingPrice > 0 ||
        current.singleVariant.images.length > 0
          ? current.singleVariant
          : null);
      const next = source
        ? cloneVariant(source, type)
        : createVariant({ variantType: type });
      setActiveVariantIdx(current.variants.length);
      return { ...current, variantType: type, variants: [...current.variants, next] };
    });
  };

  const duplicateVariant = (index: number) => {
    setForm((current) => {
      const source = current.variants[index];
      if (!source) return current;
      const next = cloneVariant(source, source.variantType || current.variantType);
      next.variantValue = source.variantValue
        ? `${source.variantValue} (copy)`
        : "";
      setActiveVariantIdx(current.variants.length);
      return { ...current, variants: [...current.variants, next] };
    });
  };

  const removeVariant = (index: number) => {
    setForm((current) => {
      const variants = current.variants.filter((_, i) => i !== index);
      setActiveVariantIdx((currentIndex) =>
        Math.min(currentIndex, Math.max(variants.length - 1, 0)),
      );
      return { ...current, variants };
    });
  };

  const selectVariantType = (type: string) => {
    setForm((current) => ({
      ...current,
      variantType: type,
      variants: current.variants.map((variant) => ({
        ...variant,
        variantType: type,
        ...(isSizeVariantType(type)
          ? { nestedSizeEnabled: false, sizes: [] }
          : {}),
      })),
    }));
  };

  const toggleVariants = (enabled: boolean) => {
    setErrors((current) => {
      const next = { ...current };
      delete next.variants;
      return next;
    });
    if (!enabled) {
      update({
        hasVariants: false,
        sizeConfig: { ...emptyProductSizeConfig },
        singleVariant: {
          ...form.singleVariant,
          nestedSizeEnabled: false,
          sizes: [],
        },
        variants: form.variants.map((variant) => ({
          ...variant,
          nestedSizeEnabled: false,
          sizes: [],
        })),
      });
      return;
    }

    setForm((current) => {
      if (current.variants.length > 0) {
        return { ...current, hasVariants: true };
      }
      const type = current.variantType || presets[0] || "Color";
      const hasSingleData =
        current.singleVariant.variantValue ||
        current.singleVariant.sellingPrice > 0 ||
        current.singleVariant.images.length > 0;
      const first = hasSingleData
        ? cloneVariant(current.singleVariant, type)
        : createVariant({ variantType: type });
      setActiveVariantIdx(0);
      return {
        ...current,
        hasVariants: true,
        variantType: type,
        variants: [first],
      };
    });
  };

  const validate = (): Record<string, string> => {
    const next: Record<string, string> = {};

    if (!form.title.trim()) next.title = "Add a product title.";
    if (!form.brand.trim()) next.brand = "Add a brand name.";
    if (!form.categoryId) next.categoryId = "Select a category.";
    if (!form.shippingWeight || Number(form.shippingWeight) <= 0) {
      next.shippingWeight = "Add a shipping weight above 0.";
    }

    const list = form.hasVariants ? form.variants : [form.singleVariant];
    if (form.hasVariants && list.length === 0) {
      next.variants = "Add at least one variant.";
    }

    list.forEach((variant, index) => {
      const prefix = form.hasVariants ? `variant-${index}-` : "single-";
      if (form.hasVariants && !variant.variantValue.trim()) {
        next[`${prefix}value`] = "Add a variant value.";
      }
      if (!variant.sellingPrice || variant.sellingPrice <= 0) {
        next[`${prefix}price`] = "Add a selling price.";
      } else if (
        variant.actualPrice > 0 &&
        variant.actualPrice < variant.sellingPrice
      ) {
        next[`${prefix}price`] = "MRP must be at least the selling price.";
      }
      if (variant.images.length > 5) {
        next[`${prefix}images`] = "Use at most 5 images.";
      }
      const nestedActive = Boolean(
        form.sizeConfig.useSizeChart &&
          variant.nestedSizeEnabled &&
          !isSizeVariantType(form.variantType),
      );
      if (nestedActive) {
        if (
          variant.sizes.some(
            (entry) => !Number(entry.sellingPrice) || entry.sellingPrice <= 0,
          )
        ) {
          next[`${prefix}sizes`] =
            "Add a selling price for every selected size.";
        } else if (
          variant.sizes.some(
            (entry) =>
              entry.actualPrice > 0 && entry.actualPrice < entry.sellingPrice,
          )
        ) {
          next[`${prefix}sizes`] =
            "Size MRP must be at least the size selling price.";
        }
      }
    });

    if (form.hasVariants && form.sizeConfig.useSizeChart) {
      if (!form.sizeConfig.chartId) {
        next.sizeChart = "Select a size chart.";
      } else if (form.sizeConfig.selectedSizes.length === 0) {
        next.sizeChart = "Select at least one available size.";
      }
    }

    if (form.hasVariants) {
      const values = form.variants.map((variant) =>
        variant.variantValue.trim().toLowerCase(),
      );
      if (new Set(values.filter(Boolean)).size !== values.filter(Boolean).length) {
        next.variants = "Each variant needs a different value.";
      }
    }

    return next;
  };

  // Re-check a single field on blur so only corrected fields clear their error.
  const revalidateField = (key: string) => {
    setErrors((current) => {
      if (!current[key]) return current;
      const nextFound = validate();
      if (nextFound[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  };

  const fieldBlurKeys: Record<string, string[] | undefined> = {
    title: ["title"],
    brand: ["brand"],
    categoryId: ["categoryId"],
    shippingWeight: ["shippingWeight"],
    "single-value": ["single-value"],
    "single-price": ["single-price", "single-sizes"],
    "single-sizes": ["single-sizes"],
    "single-images": ["single-images"],
    sizeChart: ["sizeChart"],
  };

  const revalidateFieldGroup = (fieldKey: string) => {
    if (fieldKey.startsWith("variant-")) {
      const index = fieldKey.split("-")[1] ?? "0";
      const key = fieldKey.split("-").slice(2).join("-");
      const target = `variant-${index}-${key}`;
      const keys =
        key === "price"
          ? [target, `variant-${index}-sizes`]
          : [target];
      setErrors((current) => {
        if (!keys.some((entry) => current[entry])) return current;
        const nextFound = validate();
        const next = { ...current };
        let changed = false;
        for (const entry of keys) {
          if (!nextFound[entry]) {
            delete next[entry];
            changed = true;
          }
        }
        return changed ? next : current;
      });
      return;
    }
    const keys = fieldBlurKeys[fieldKey] ?? [fieldKey];
    setErrors((current) => {
      if (!keys.some((entry) => current[entry])) return current;
      const nextFound = validate();
      const next = { ...current };
      let changed = false;
      for (const entry of keys) {
        if (!nextFound[entry]) {
          delete next[entry];
          changed = true;
        }
      }
      return changed ? next : current;
    });
  };

  const buildPayload = (status: "DRAFT" | "PUBLISHED") => {
    const toSpecs = (variant: VariantState) => {
      const specs: Record<string, Record<string, string>> = {};
      for (const section of variant.specifications) {
        const rows = section.rows.filter(
          (row) => row.key.trim() && row.value.trim(),
        );
        if (rows.length === 0) continue;
        specs[section.name.trim() || "General"] = Object.fromEntries(
          rows.map((row) => [row.key.trim(), row.value.trim()]),
        );
      }
      return specs;
    };

    const allVariants = form.hasVariants
      ? form.variants
      : [form.singleVariant];
    const resolveNested = (variant: VariantState) =>
      Boolean(
        form.hasVariants &&
          form.sizeConfig.useSizeChart &&
          variant.nestedSizeEnabled &&
          !isSizeVariantType(form.variantType || variant.variantType),
      );
    const nestedSizesEnabled = allVariants.some(resolveNested);

    const toVariant = (variant: VariantState) => {
      const variantNested = resolveNested(variant);
      return {
        variantType: (form.variantType || variant.variantType).trim(),
        variantValue: variant.variantValue.trim(),
        name: `${form.title.trim()}${
          variant.variantValue.trim() ? ` - ${variant.variantValue.trim()}` : ""
        }`,
        actualPrice: Number(variant.actualPrice) || 0,
        sellingPrice: Number(variant.sellingPrice) || 0,
        returnPeriodDays: variant.returnPeriodDays,
        specifications: toSpecs(variant),
        nestedSizeEnabled: variantNested,
        quantity: variantNested
          ? variant.sizes.reduce(
              (sum, entry) => sum + (Number(entry.quantity) || 0),
              0,
            )
          : Number(variant.quantity) || 0,
        lowStockThreshold: Number(variant.lowStockThreshold) || 0,
        ...(variantNested
          ? {
              sizes: variant.sizes.map((entry) => ({
                label: entry.label,
                quantity: Number(entry.quantity) || 0,
                lowStockThreshold: Number(entry.lowStockThreshold) || 0,
                sellingPrice: Number(entry.sellingPrice) || 0,
                actualPrice: Number(entry.actualPrice) || 0,
              })),
            }
          : {}),
        imageCount: variant.images.length,
      };
    };

    const sizeConfig =
      form.hasVariants && form.sizeConfig.useSizeChart
      ? {
          useSizeChart: true,
          chartId: form.sizeConfig.chartId,
          selectedSizes: form.sizeConfig.selectedSizes,
          nestedSizeEnabled: nestedSizesEnabled,
          ...(form.sizeConfig.subtype
            ? { subtype: form.sizeConfig.subtype }
            : {}),
        }
      : undefined;

    const manufacturer: Record<string, Record<string, string>> = {};
    form.manufacturer
      .filter((row) => row.key.trim() && row.value.trim())
      .forEach((row, index) => {
        manufacturer[String(index)] = { [row.key.trim()]: row.value.trim() };
      });

    const warranty: Record<string, string> = {};
    for (const row of form.warranty) {
      if (row.key.trim() && row.value.trim()) {
        warranty[row.key.trim()] = row.value.trim();
      }
    }

    return {
      title: form.title.trim(),
      brand: form.brand.trim(),
      categoryId: form.categoryId,
      description: form.description.trim(),
      shippingWeight: Number(form.shippingWeight) || 0,
      tags: form.tags,
      seoTitle: stripProductMetaTitleSuffix(
        form.seoTitle,
        options.store?.name,
      ),
      seoDescription: form.seoDescription.trim(),
      manufacturer,
      warranty,
      hasVariants: form.hasVariants,
      status,
      ...(sizeConfig ? { sizeConfig } : {}),
      ...(targetGroupId ? { groupId: targetGroupId } : {}),
      ...(form.hasVariants
        ? { variants: form.variants.map(toVariant) }
        : { singleVariant: toVariant(form.singleVariant) }),
    };
  };

  const handleSave = async (status: "DRAFT" | "PUBLISHED") => {
    if (saving) return;
    if (!activeStore) {
      toast.error("Select a store before saving the product.");
      return;
    }

    const found = validate();
    setErrors(found);

    if (Object.keys(found).length > 0) {
      toast.error("Please fix the highlighted fields before you continue.");
      window.setTimeout(() => {
        document
          .querySelector("[data-invalid='true']")
          ?.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 60);
      return;
    }

    setSaving(status);

    const uploadProgress = useUploadProgress.getState();
    const hasFiles = (form.hasVariants
      ? form.variants
      : [form.singleVariant]
    ).some((variant) => variant.images.some((image) => image.file));
    if (hasFiles) {
      uploadProgress.start(
        status === "PUBLISHED" ? "Publishing product" : "Saving draft",
      );
    }

    try {
      const payload = buildPayload(status);
      const uploadVariants = form.hasVariants
        ? form.variants
        : [form.singleVariant];

      const body = new FormData();
      body.append("productData", JSON.stringify(payload));

      uploadVariants.forEach((variant, variantIndex) => {
        variant.images.forEach((image) => {
          if (image.file) body.append(`images_${variantIndex}`, image.file);
        });
      });

      await runOptimisticMutation<unknown, any>({
        request: async () => {
          await api.post("/dashboard/products", body, {
            headers: { "Content-Type": "multipart/form-data" },
            onUploadProgress: (event) => {
              if (!event.total) return;
              uploadProgress.setProgress(
                Math.round((event.loaded / event.total) * 90),
              );
            },
          });
        },
        patches: [
          revalidateDashboardPathPatch(activeStore, "/dashboard/products"),
          revalidateDashboardPathPatch(
            activeStore,
            "/dashboard/products/options",
          ),
          revalidateDashboardPathPatch(activeStore, "/dashboard/inventory"),
          revalidateDashboardPathPatch(activeStore, "/dashboard/discounts"),
        ],
      });
      if (hasFiles) uploadProgress.finish();

      toast.success(
        status === "PUBLISHED"
          ? "Product published successfully."
          : "Draft saved successfully.",
      );
      router.push("/products");
    } catch (error) {
      if (hasFiles) uploadProgress.finish();
      toast.error(
        getErrorMessage(error, "Could not save the product. Please try again."),
      );
      setSaving(null);
    }
  };

  const selectedVariantIndex = form.hasVariants
    ? Math.min(activeVariantIdx, Math.max(form.variants.length - 1, 0))
    : -1;

  const renderSizeChartSection = (
    variant: VariantState,
    onNestedChange: (enabled: boolean) => void,
  ) => {
    if (!form.hasVariants) return null;
    return (
    <div data-invalid={Boolean(errors.sizeChart)}>
      <ProductSizeChartSection
        categoryId={form.categoryId}
        categoryLabel={categoryLabel}
        brand={form.brand}
        value={form.sizeConfig}
        onChange={updateSizeConfig}
        nestedSizeEnabled={Boolean(
          variant.nestedSizeEnabled &&
            !isSizeVariantType(form.variantType || variant.variantType),
        )}
        onNestedSizeEnabledChange={onNestedChange}
        variantType={form.variantType || variant.variantType}
      />
      {errors.sizeChart && (
        <p className="mt-1.5 text-[11px] font-medium text-destructive">
          {errors.sizeChart}
        </p>
      )}
    </div>
    );
  };

  const renderActionButtons = () => (
    <>
      <button
        type="button"
        onClick={() => handleSave("DRAFT")}
        disabled={saving !== null}
        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 py-2 text-xs font-medium text-foreground transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-60"
      >
        {saving === "DRAFT" ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <Save className="h-3.5 w-3.5" />
        )}
        {saving === "DRAFT" ? "Saving..." : "Save Draft"}
      </button>
      <button
        type="button"
        onClick={() => handleSave("PUBLISHED")}
        disabled={saving !== null}
        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-accent-foreground shadow-sm transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {saving === "PUBLISHED" ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <Plus className="h-3.5 w-3.5" />
        )}
        {saving === "PUBLISHED" ? "Publishing..." : "Publish Product"}
      </button>
    </>
  );

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Link
            href="/products"
            aria-label="Back to products"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-border bg-card text-muted-foreground transition hover:bg-muted hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-foreground">
              {targetGroupId ? "Add Variant" : "Add New Product"}
            </h1>
            <p className="text-xs text-muted-foreground">
              {targetGroupId
                ? `New variant under "${groupTitle ?? "this product"}".`
                : "One product group with one or more variants."}
            </p>
          </div>
        </div>

        <div ref={topActionsRef} className="flex items-center gap-2">
          {renderActionButtons()}
        </div>
      </div>

      {optionsError && (
        <div className="flex flex-col gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-foreground sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-destructive" />
            <span>Could not load categories and brands.</span>
          </div>
          <button
            type="button"
            onClick={() => void mutateOptions()}
            className="inline-flex w-fit cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium transition hover:bg-muted"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Try again
          </button>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[minmax(0,1fr)_340px] 2xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-5">
          <Section icon={Package} title="Product Details" subtitle="Name, description and the basics of this product group.">
            <Field label="Product Title" error={errors.title} required>
              <input
                type="text"
                value={form.title}
                onChange={(event) => update({ title: event.target.value })}
                onBlur={() => revalidateField("title")}
                placeholder="e.g. ASUS ExpertBook P1 (i3 14th Gen)"
                className={cn(inputClass, errors.title && "border-destructive")}
              />
            </Field>

            <Field
              label="URL Slug"
              hint="Made from the title. Cannot be changed."
            >
              <div className="flex cursor-not-allowed items-center overflow-hidden rounded-xl border border-border bg-muted/60">
                <span className="whitespace-nowrap px-3.5 py-2.5 text-xs text-muted-foreground">
                  /products/
                </span>
                <span className="flex-1 truncate py-2.5 text-sm text-foreground/80">
                  {slug || "your-product-name"}
                </span>
                <span className="px-3 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                  Read only
                </span>
              </div>
            </Field>

            <Field label="Description">
              <AutoTextarea
                value={form.description}
                onChange={(value) => update({ description: value })}
                placeholder="Write what the product is, its main features and what is in the box."
                minRows={4}
              />
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Brand" error={errors.brand} required>
                <BrandSelect
                  value={form.brand}
                  options={brandOptions}
                  loading={optionsLoading}
                  onChange={(value) => {
                    update({ brand: value });
                    revalidateField("brand");
                  }}
                />
              </Field>

              <Field label="Category" error={errors.categoryId} required>
                <CategorySelect
                  value={form.categoryId}
                  groups={categoryGroups}
                  loading={optionsLoading}
                  onChange={(value) => {
                    handleCategoryChange(value);
                    revalidateField("categoryId");
                  }}
                />
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Tags" hint="Press Enter to add a tag.">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={tagInput}
                    onChange={(event) => setTagInput(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault();
                        addTag();
                      }
                    }}
                    placeholder="e.g. 2 Star, Capacity: 0.9 Ton"
                    className={cn(inputClass, "flex-1")}
                  />
                  <button
                    type="button"
                    onClick={addTag}
                    className="cursor-pointer rounded-xl border border-border bg-card px-3 text-xs font-medium text-foreground transition hover:bg-muted"
                  >
                    Add
                  </button>
                </div>
                {form.tags.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {form.tags.map((tag) => (
                      <Badge
                        key={tag}
                        variant="secondary"
                        className="gap-1 bg-muted pr-1 text-[10px] text-foreground"
                      >
                        {tag}
                        <button
                          type="button"
                          aria-label={`Remove ${tag}`}
                          onClick={() =>
                            update({
                              tags: form.tags.filter((item) => item !== tag),
                            })
                          }
                          className="cursor-pointer rounded-sm p-0.5 hover:bg-background"
                        >
                          <X className="h-2.5 w-2.5" />
                        </button>
                      </Badge>
                    ))}
                  </div>
                )}
              </Field>

              <Field
                label="Shipping Weight (kg)"
                error={errors.shippingWeight}
                required
              >
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.shippingWeight}
                  onChange={(event) =>
                    update({ shippingWeight: event.target.value })
                  }
                  onBlur={() => revalidateField("shippingWeight")}
                  placeholder="e.g. 1.3"
                  className={cn(
                    inputClass,
                    errors.shippingWeight && "border-destructive",
                  )}
                />
              </Field>
            </div>
          </Section>

          <Section
            icon={Globe}
            title="Search Engine Listing"
            subtitle="How this product looks on search results."
          >
            <Field
              label="Meta Title"
              hint={`${form.seoTitle.length}/200 characters`}
            >
              <div className="flex items-stretch overflow-hidden rounded-xl border border-border bg-background focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/15">
                <input
                  type="text"
                  value={form.seoTitle}
                  onChange={(event) =>
                    update({ seoTitle: event.target.value.slice(0, 200) })
                  }
                  placeholder={form.title || "Product title"}
                  className="min-w-0 flex-1 bg-transparent px-3.5 py-2.5 text-sm text-foreground outline-none placeholder:text-muted-foreground/70"
                />
                <span className="flex shrink-0 items-center border-l border-border bg-muted/60 px-3 text-xs font-medium text-muted-foreground">
                  {productMetaTitleSuffix(options.store?.name)}
                </span>
              </div>
            </Field>
            <Field
              label="Meta Description"
              hint={`${form.seoDescription.length}/500 characters`}
            >
              <AutoTextarea
                value={form.seoDescription}
                onChange={(value) =>
                  update({ seoDescription: value.slice(0, 500) })
                }
                placeholder={
                  form.description
                    ? form.description.slice(0, 160)
                    : "Short summary for search engines."
                }
                minRows={2}
              />
            </Field>
          </Section>

          <Section
            icon={ShieldCheck}
            title="Manufacturer"
            subtitle="The same fields that the marketplace shows on the product page."
          >
            <KeyValueEditor
              rows={form.manufacturer}
              presets={MANUFACTURER_PRESETS}
              keyPlaceholder="Field name"
              valuePlaceholder="Value"
              onChange={(rows) => update({ manufacturer: rows })}
              addLabel="Add manufacturer field"
            />
          </Section>

          <Section
            icon={FileText}
            title="Warranty"
            subtitle="Warranty summary, what is covered and what is not."
          >
            <KeyValueEditor
              rows={form.warranty}
              presets={WARRANTY_PRESETS}
              keyPlaceholder="Field name"
              valuePlaceholder="Value"
              multiline
              onChange={(rows) => update({ warranty: rows })}
              addLabel="Add warranty field"
            />
          </Section>

          <Card className="overflow-hidden border-border shadow-sm">
            <CardContent className="p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Layers className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-foreground">
                      Product Variants
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {form.hasVariants
                        ? `${form.variants.length} variant${form.variants.length === 1 ? "" : "s"} in this product`
                        : "Single product. Turn on to sell sizes, colours or storage."}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-medium text-muted-foreground">
                    {form.hasVariants ? "On" : "Off"}
                  </span>
                  <Switch
                    checked={form.hasVariants}
                    onCheckedChange={toggleVariants}
                  />
                </div>
              </div>

              <AnimatePresence initial={false}>
                {form.hasVariants && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="mt-4 space-y-3 border-t border-border pt-4">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                        1. Select the variant type
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        {presets.map((type) => (
                          <button
                            key={type}
                            type="button"
                            onClick={() => selectVariantType(type)}
                            className={cn(
                              "cursor-pointer rounded-full border px-3 py-1.5 text-xs font-medium transition",
                              form.variantType === type
                                ? "border-primary bg-primary text-primary-foreground shadow-sm"
                                : "border-border bg-card text-foreground hover:border-primary/50 hover:bg-muted",
                            )}
                          >
                            {type}
                          </button>
                        ))}
                        <div className="flex items-center gap-1">
                          <input
                            type="text"
                            value={customType}
                            onChange={(event) => setCustomType(event.target.value)}
                            onKeyDown={(event) => {
                              if (event.key === "Enter" && customType.trim()) {
                                event.preventDefault();
                                selectVariantType(customType.trim());
                                setCustomType("");
                              }
                            }}
                            placeholder="Custom type"
                            className="w-32 rounded-full border border-border bg-background px-3 py-1.5 text-xs text-foreground outline-none transition focus:border-accent"
                          />
                          <button
                            type="button"
                            disabled={!customType.trim()}
                            onClick={() => {
                              selectVariantType(customType.trim());
                              setCustomType("");
                            }}
                            className="cursor-pointer rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            Use
                          </button>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                          2. Add variants
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            addVariant(form.variantType || presets[0] || "Color")
                          }
                          className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-foreground px-3 py-1.5 text-xs font-medium text-background transition hover:opacity-90"
                        >
                          <Plus className="h-3 w-3" />
                          Add variant
                        </button>
                        <span className="text-[11px] text-muted-foreground">
                          New variants copy the price, stock, specifications and
                          images of the previous one.
                        </span>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </CardContent>
          </Card>

          {!form.hasVariants && (
            <VariantEditor
              data={form.singleVariant}
              title={form.title}
              variantType=""
              onChange={updateSingle}
              errors={errors}
              errorPrefix="single-"
              onDuplicate={undefined}
              onRemove={undefined}
              onFieldBlur={(field) => revalidateFieldGroup(`single-${field}`)}
              nestedSizeEnabled={Boolean(
                form.singleVariant.nestedSizeEnabled &&
                  !isSizeVariantType(form.singleVariant.variantType),
              )}
              sizeChart={renderSizeChartSection(
                form.singleVariant,
                (enabled) => updateSingle({ nestedSizeEnabled: enabled }),
              )}
            />
          )}

          {form.hasVariants && (
            <div className="space-y-4">
              {form.variants.length === 0 ? (
                <Card className="border-border shadow-sm">
                  <CardContent className="flex flex-col items-center gap-2 p-10 text-center">
                    <Boxes className="h-6 w-6 text-muted-foreground" />
                    <p className="text-sm font-medium text-foreground">
                      No variants yet
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Select a variant type above, then click Add variant.
                    </p>
                  </CardContent>
                </Card>
              ) : (
                <>
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {form.variants.map((variant, index) => (
                      <button
                        key={variant.id}
                        type="button"
                        onClick={() => setActiveVariantIdx(index)}
                        className={cn(
                          "flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-xl px-3 py-2 text-xs font-medium transition",
                          selectedVariantIndex === index
                            ? "bg-foreground text-background shadow-sm"
                            : "border border-border bg-card text-foreground hover:bg-muted",
                        )}
                      >
                        <span
                          className={cn(
                            "rounded-full px-1.5 py-0.5 text-[9px] font-bold",
                            selectedVariantIndex === index
                              ? "bg-background/20 text-background"
                              : "bg-primary/10 text-primary",
                          )}
                        >
                          {variant.variantValue
                            ? variant.variantValue.substring(0, 3).toUpperCase()
                            : String(index + 1)}
                        </span>
                        {variant.variantValue || `Variant ${index + 1}`}
                      </button>
                    ))}
                  </div>

                  {form.variants[selectedVariantIndex] && (
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                        <div className="flex items-center gap-2">
                          <Badge className="bg-primary/10 text-[10px] text-primary">
                            Variant {selectedVariantIndex + 1}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => duplicateVariant(selectedVariantIndex)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground"
                          >
                            <Copy className="h-3.5 w-3.5" />
                            Copy
                          </button>
                          {form.variants.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeVariant(selectedVariantIndex)}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-medium text-destructive transition hover:bg-destructive/10"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Remove
                            </button>
                          )}
                        </div>
                      </div>

                      <VariantEditor
                        data={form.variants[selectedVariantIndex]}
                        title={form.title}
                        variantType={form.variantType}
                        onChange={(patch) =>
                          updateVariant(selectedVariantIndex, patch)
                        }
                        errors={errors}
                        errorPrefix={`variant-${selectedVariantIndex}-`}
                        onDuplicate={() => duplicateVariant(selectedVariantIndex)}
                        onRemove={
                          form.variants.length > 1
                            ? () => removeVariant(selectedVariantIndex)
                            : undefined
                        }
                        onFieldBlur={(field) =>
                          revalidateFieldGroup(
                            `variant-${selectedVariantIndex}-${field}`,
                          )
                        }
                        nestedSizeEnabled={Boolean(
                          form.variants[selectedVariantIndex]
                            ?.nestedSizeEnabled &&
                            !isSizeVariantType(
                              form.variantType ||
                                form.variants[selectedVariantIndex]
                                  ?.variantType,
                            ),
                        )}
                        sizeChart={renderSizeChartSection(
                          form.variants[selectedVariantIndex]!,
                          (enabled) =>
                            updateVariant(selectedVariantIndex, {
                              nestedSizeEnabled: enabled,
                            }),
                        )}
                      />
                    </div>
                  )}
                </>
              )}
              {errors.variants && (
                <p className="flex items-center gap-1.5 text-xs font-medium text-destructive">
                  <AlertCircle className="h-3.5 w-3.5" />
                  {errors.variants}
                </p>
              )}
            </div>
          )}
        </div>

        <div className="hidden lg:block">
          <div className="sticky top-4 space-y-4">
            <MarketplacePreview
              form={form}
              variant={activeVariant}
              discount={discount}
              categoryLabel={categoryLabel}
              onSelectVariant={
                form.hasVariants ? setActiveVariantIdx : undefined
              }
              activeIndex={selectedVariantIndex}
            />

            <Card className="border-border shadow-sm">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  <Search className="h-3 w-3" />
                  Search result preview
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="rounded-xl border border-border bg-background p-3">
                  <p className="truncate text-xs font-medium text-foreground">
                    {buildProductMetaTitle(
                      form.seoTitle || form.title,
                      options.store?.name,
                    )}
                  </p>
                  <p className="mt-0.5 truncate text-[10px] text-primary">
                    marketly.com/products/{slug || "your-product-name"}
                  </p>
                  <p className="mt-1 line-clamp-2 text-[10px] leading-relaxed text-muted-foreground">
                    {form.seoDescription ||
                      (form.description
                        ? form.description.slice(0, 160)
                        : "Add a meta description to control how this product looks in search results.")}
                  </p>
                </div>
              </CardContent>
            </Card>

            {!topActionsVisible && !bottomActionsVisible && (
              <Card className="border-border shadow-sm">
                <CardContent className="flex flex-col gap-2 p-3">
                  {renderActionButtons()}
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>

      <div
        ref={bottomActionsRef}
        className="flex flex-wrap items-center justify-end gap-2 border-t border-border pt-4"
      >
        {renderActionButtons()}
      </div>
    </div>
  );
}

/* ─────────────────────────── preview ─────────────────────────── */

function MarketplacePreview({
  form,
  variant,
  discount,
  categoryLabel,
  onSelectVariant,
  activeIndex,
}: {
  form: FormState;
  variant?: VariantState;
  discount: number;
  categoryLabel: string;
  onSelectVariant?: (index: number) => void;
  activeIndex: number;
}) {
  const images = variant?.images ?? [];
  const cover = images.find((image) => image.isCover) ?? images[0];
  const [activeImage, setActiveImage] = useState(0);

  useEffect(() => {
    setActiveImage(0);
  }, [variant?.id]);

  const shownImage = images[activeImage] ?? cover;
  const inStock =
    Boolean(variant) &&
    deriveStockStatus(variant!.quantity, variant!.lowStockThreshold) !==
      "OUT_OF_STOCK";
  const specPreview = useMemo(() => {
    const rows: { key: string; value: string }[] = [];
    for (const section of variant?.specifications ?? []) {
      for (const row of section.rows) {
        if (row.key.trim() && row.value.trim()) {
          rows.push({ key: row.key.trim(), value: row.value.trim() });
        }
        if (rows.length >= 3) break;
      }
      if (rows.length >= 3) break;
    }
    return rows;
  }, [variant?.specifications]);

  return (
    <Card className="overflow-hidden border-border shadow-sm">
      <div className="flex items-center justify-between gap-2 border-b border-border bg-muted/40 px-3.5 py-2">
        <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
          <Eye className="h-3 w-3 text-primary" />
          Live marketplace preview
        </div>
        <span className="rounded-full border border-border bg-card px-2 py-0.5 text-[9px] font-medium text-muted-foreground">
          marketly.com
        </span>
      </div>

      <CardContent className="space-y-2.5 p-3">
        <p className="flex items-center gap-1 truncate text-[9px] text-muted-foreground">
          <span>Marketplace</span>
          <span className="opacity-50">›</span>
          <span className="truncate">{categoryLabel || "Category"}</span>
        </p>

        <div>
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-border bg-muted">
            {shownImage ? (
              <img
                src={shownImage.preview}
                alt=""
                className="absolute inset-0 h-full w-full object-cover"
              />
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 text-muted-foreground">
                <ImageIcon className="h-6 w-6 opacity-60" />
                <span className="text-[9px]">Add a product image</span>
              </div>
            )}
            {discount > 0 && (
              <span className="absolute left-2.5 top-2.5 rounded-full bg-foreground px-2 py-0.5 text-[9px] font-semibold text-background">
                {discount}% OFF
              </span>
            )}
            {!inStock && (variant?.sellingPrice ?? 0) > 0 && (
              <span className="absolute right-2.5 top-2.5 rounded-full bg-background/95 px-2 py-0.5 text-[9px] font-medium text-muted-foreground">
                Out of stock
              </span>
            )}
          </div>

          {images.length > 1 && (
            <div className="mt-1.5 grid grid-cols-5 gap-1.5">
              {images.map((image, index) => (
                <button
                  key={image.id}
                  type="button"
                  onClick={() => setActiveImage(index)}
                  className={cn(
                    "relative aspect-square cursor-pointer overflow-hidden rounded-md border bg-muted transition",
                    index === activeImage
                      ? "border-foreground"
                      : "border-border hover:border-foreground/40",
                  )}
                >
                  <img
                    src={image.preview}
                    alt=""
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-1.5">
          <p className="text-[9px] font-mono uppercase tracking-[0.18em] text-muted-foreground">
            {form.brand.trim() || "Brand"}
          </p>
          <p className="text-[13px] font-semibold leading-snug text-foreground">
            {form.title.trim() || "Product title"}
            {form.hasVariants && variant?.variantValue
              ? ` - ${variant.variantValue}`
              : ""}
          </p>
          <div className="flex items-center gap-1.5 text-[10px]">
            <span className="inline-flex items-center gap-0.5">
              {[1, 2, 3, 4, 5].map((star) => (
                <Star
                  key={star}
                  className="h-2.5 w-2.5 text-foreground/20"
                />
              ))}
            </span>
            <span className="font-medium text-foreground">New</span>
            <span className="text-muted-foreground">No reviews yet</span>
          </div>
        </div>

        <div>
          <div className="flex flex-wrap items-end gap-2">
            <span className="text-lg font-bold tracking-tight text-foreground">
              ₹{money(variant?.sellingPrice ?? 0)}
            </span>
            {(variant?.actualPrice ?? 0) > (variant?.sellingPrice ?? 0) && (
              <>
                <span className="mb-0.5 text-xs text-muted-foreground line-through">
                  ₹{money(variant?.actualPrice ?? 0)}
                </span>
                <span className="mb-0.5 rounded-full bg-amber-500/10 px-1.5 py-0.5 text-[9px] font-medium text-amber-600 dark:text-amber-400">
                  Save ₹
                  {money(
                    (variant?.actualPrice ?? 0) - (variant?.sellingPrice ?? 0),
                  )}
                </span>
              </>
            )}
          </div>
          <p className="mt-0.5 text-[9px] text-muted-foreground">
            Inclusive of all taxes
          </p>
        </div>

        {form.hasVariants && form.variants.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {form.variants.map((item, index) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectVariant?.(index)}
                className={cn(
                  "cursor-pointer rounded-full border px-2 py-0.5 text-[10px] transition",
                  index === activeIndex
                    ? "border-foreground bg-foreground text-background"
                    : "border-border text-muted-foreground hover:border-foreground/40 hover:text-foreground",
                )}
              >
                {item.variantValue || `Option ${index + 1}`}
              </button>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
          <span
            className={cn(
              "h-1.5 w-1.5 rounded-full",
              inStock ? "bg-emerald-500" : "bg-red-500",
            )}
          />
          <span
            className={cn(
              inStock
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-red-600 dark:text-red-400",
            )}
          >
            {inStock
              ? (variant?.quantity ?? 0) <= 10
                ? `Only ${variant?.quantity} left in stock`
                : "In stock"
              : "Out of stock"}
          </span>
        </div>

        {specPreview.length > 0 && (
          <div className="overflow-hidden rounded-xl border border-border">
            {specPreview.map((row, index) => (
              <div
                key={`${row.key}-${index}`}
                className="flex gap-3 border-b border-border/60 px-2.5 py-1.5 text-[9px] last:border-b-0"
              >
                <span className="w-20 shrink-0 text-muted-foreground">
                  {row.key}
                </span>
                <span className="min-w-0 flex-1 truncate text-foreground/90">
                  {row.value}
                </span>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

/* ─────────────────────────── variant editor ─────────────────────────── */

function VariantEditor({
  data,
  title,
  variantType,
  onChange,
  errors,
  errorPrefix,
  onDuplicate,
  onRemove,
  nestedSizeEnabled = false,
  sizeChart,
  onFieldBlur,
}: {
  data: VariantState;
  title: string;
  variantType: string;
  onChange: (patch: Partial<VariantState>) => void;
  errors: Record<string, string>;
  errorPrefix: string;
  onDuplicate?: () => void;
  onRemove?: () => void;
  nestedSizeEnabled?: boolean;
  sizeChart?: React.ReactNode;
  onFieldBlur?: (field: string) => void;
}) {
  const priceError = errors[`${errorPrefix}price`];
  const valueError = errors[`${errorPrefix}value`];
  const sizesError = errors[`${errorPrefix}sizes`];
  const derivedStatus = deriveStockStatus(
    data.quantity,
    data.lowStockThreshold,
  );

  const updateSizeRow = (
    label: string,
    patch: Partial<VariantSizeState>,
  ) => {
    const sizes = data.sizes.map((entry) =>
      entry.label === label ? { ...entry, ...patch } : entry,
    );
    const editsPrice = "sellingPrice" in patch || "actualPrice" in patch;
    onChange({
      sizes,
      quantity: sizes.reduce(
        (sum, entry) => sum + (Number(entry.quantity) || 0),
        0,
      ),
      ...(editsPrice ? { samePriceForSizes: false } : {}),
    });
  };

  const updateVariantPrice = (
    patch: Partial<Pick<VariantState, "sellingPrice" | "actualPrice">>,
  ) => {
    onChange({
      ...patch,
      ...(data.samePriceForSizes
        ? {
            sizes: data.sizes.map((entry) => ({ ...entry, ...patch })),
          }
        : {}),
    });
  };

  const setSamePriceForSizes = (checked: boolean) => {
    onChange({
      samePriceForSizes: checked,
      ...(checked
        ? {
            sizes: data.sizes.map((entry) => ({
              ...entry,
              sellingPrice: data.sellingPrice,
              actualPrice: data.actualPrice,
            })),
          }
        : {}),
    });
  };

  return (
    <div className="space-y-5">
      <Section
        icon={Tag}
        title={variantType ? `${variantType} details` : "Variant details"}
        subtitle="The value buyers pick, such as a colour or a size."
      >
        {variantType && (
          <div className="flex items-center gap-2">
            <span className="text-[11px] text-muted-foreground">
              Variant type
            </span>
            <Badge className="bg-primary/10 text-[10px] text-primary">
              {variantType}
            </Badge>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label={variantType ? `${variantType} value` : "Variant value"}
            error={valueError}
            required={Boolean(variantType)}
          >
            <input
              type="text"
              value={data.variantValue}
              onChange={(event) => onChange({ variantValue: event.target.value })}
              onBlur={() => onFieldBlur?.("value")}
              placeholder={
                variantType === "Color"
                  ? "e.g. Space Gray"
                  : variantType === "Size"
                    ? "e.g. Large"
                    : variantType === "Storage"
                      ? "e.g. 128 GB"
                      : "e.g. Non Wi-Fi"
              }
              className={cn(inputClass, valueError && "border-destructive")}
            />
          </Field>

          <Field label="Variant name" hint="Made from the product title and the value.">
            <input
              type="text"
              value={
                title && data.variantValue
                  ? `${title} - ${data.variantValue}`
                  : data.variantValue
              }
              disabled
              placeholder="Auto-generated"
              className={cn(inputClass, "bg-muted/50")}
            />
          </Field>
        </div>
      </Section>

      <Section
        icon={Package}
        title="Pricing & returns"
        subtitle="The selling price is the price buyers pay."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="MRP / Actual price (₹)">
            <input
              type="number"
              min="0"
              value={data.actualPrice || ""}
                onChange={(event) =>
                  updateVariantPrice({
                    actualPrice: Number(event.target.value) || 0,
                  })
                }
                onBlur={() => onFieldBlur?.("price")}
                placeholder="e.g. 4999"
              className={inputClass}
            />
          </Field>
          <Field label="Selling price (₹)" error={priceError} required>
            <input
              type="number"
              min="0"
              value={data.sellingPrice || ""}
              onChange={(event) =>
                updateVariantPrice({
                  sellingPrice: Number(event.target.value) || 0,
                })
              }
              onBlur={() => onFieldBlur?.("price")}
              placeholder="e.g. 3999"
              className={cn(inputClass, priceError && "border-destructive")}
            />
          </Field>
        </div>

        {data.sellingPrice > 0 && data.actualPrice > data.sellingPrice && (
          <div className="flex items-center gap-4 rounded-xl bg-accent/10 p-3">
            <div>
              <p className="text-[10px] text-muted-foreground">Discount</p>
              <p className="text-sm font-bold text-primary">
                {Math.round(
                  (1 - data.sellingPrice / data.actualPrice) * 100,
                )}
                %
              </p>
            </div>
            <div className="h-8 w-px bg-border" />
            <div>
              <p className="text-[10px] text-muted-foreground">Buyer saves</p>
              <p className="text-sm font-bold text-foreground">
                ₹{money(data.actualPrice - data.sellingPrice)}
              </p>
            </div>
          </div>
        )}

        <Field
          label="Return period"
          hint="The buyer can return the item only inside this window."
        >
          <div className="flex flex-wrap gap-2">
            {(
              [
                { value: 0, label: "No return" },
                { value: 7, label: "7 days" },
                { value: 14, label: "14 days" },
              ] as const
            ).map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => onChange({ returnPeriodDays: option.value })}
                className={cn(
                  "cursor-pointer rounded-xl border px-3 py-2 text-xs font-medium transition",
                  data.returnPeriodDays === option.value
                    ? "border-primary bg-primary font-semibold text-primary-foreground shadow-sm"
                    : "border-border bg-card text-foreground hover:bg-muted",
                )}
              >
                {option.label}
              </button>
            ))}
          </div>
        </Field>
      </Section>

      {sizeChart}

      <Section
        icon={Boxes}
        title="Inventory"
        subtitle="The SKU is generated for you and cannot be edited."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="SKU" hint="This code is generated automatically.">
            <div className="flex cursor-not-allowed items-center gap-2 overflow-hidden rounded-xl border border-border bg-muted/60 px-3.5 py-2.5">
              <span className="rounded-md bg-primary/10 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-primary">
                Auto-generated
              </span>
              <span className="truncate text-xs text-muted-foreground">
                Auto-generated on save
              </span>
            </div>
          </Field>

          <Field
            label="Stock status"
            hint="Calculated automatically from stock levels."
          >
            <div
              aria-readonly="true"
              className="flex cursor-not-allowed items-center justify-between rounded-xl border border-border bg-muted/50 px-3.5 py-2.5"
            >
              <span className="flex items-center gap-2 text-xs font-medium text-foreground">
                <span
                  className={cn(
                    "h-1.5 w-1.5 rounded-full",
                    derivedStatus === "IN_STOCK"
                      ? "bg-emerald-500"
                      : derivedStatus === "LOW_STOCK"
                        ? "bg-amber-500"
                        : "bg-destructive",
                  )}
                />
                {stockStatusLabel[derivedStatus]}
              </span>
              <span className="text-[9px] font-medium uppercase tracking-wide text-muted-foreground">
                Auto
              </span>
            </div>
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Quantity"
            hint={
              nestedSizeEnabled
                ? "Calculated from the size quantities below."
                : undefined
            }
          >
            {nestedSizeEnabled ? (
              <div className="flex cursor-not-allowed items-center justify-between rounded-xl border border-border bg-muted/50 px-3.5 py-2.5">
                <span className="text-sm font-semibold text-foreground">
                  {data.quantity}
                </span>
                <span className="text-[10px] text-muted-foreground">
                  Sum of sizes
                </span>
              </div>
            ) : (
              <input
                type="number"
                min="0"
                value={data.quantity || ""}
                onChange={(event) =>
                  onChange({ quantity: Number(event.target.value) || 0 })
                }
                placeholder="0"
                className={inputClass}
              />
            )}
          </Field>
          <Field
            label="Low stock alert"
            hint={
              nestedSizeEnabled
                ? "Used as the default alert level for newly added sizes."
                : undefined
            }
          >
            <input
              type="number"
              min="0"
              value={data.lowStockThreshold || ""}
              onChange={(event) =>
                onChange({ lowStockThreshold: Number(event.target.value) || 0 })
              }
              placeholder="5"
              className={inputClass}
            />
          </Field>
        </div>

        {nestedSizeEnabled && (
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs font-semibold text-foreground">
                Size-level stock
              </p>
              <Badge
                variant="secondary"
                className="bg-primary/10 text-[9px] font-semibold uppercase tracking-wide text-primary"
              >
                Nested
              </Badge>
              <p className="text-[11px] text-muted-foreground">
                Each selected size has its own SKU, price, quantity, and status.
                Size SKUs are generated when you save the product.
              </p>
            </div>

            <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-border bg-muted/30 px-3 py-2.5">
              <input
                type="checkbox"
                checked={data.samePriceForSizes}
                onChange={(event) =>
                  setSamePriceForSizes(event.target.checked)
                }
                className="mt-0.5 h-4 w-4 cursor-pointer accent-primary"
              />
              <span>
                <span className="block text-xs font-medium text-foreground">
                  Same price for all sizes
                </span>
                <span className="block text-[11px] text-muted-foreground">
                  Copies the variant selling price and MRP to every selected
                  size. Editing a size price turns this off.
                </span>
              </span>
            </label>

            {sizesError && (
              <p className="text-xs text-destructive">{sizesError}</p>
            )}

            {data.sizes.length === 0 ? (
              <p className="rounded-xl border border-dashed border-border bg-muted/30 px-3 py-3 text-[11px] text-muted-foreground">
                Select available sizes in the Size Chart section to add
                size-level stock.
              </p>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-border">
                <div className="min-w-[800px]">
                  <div className="grid grid-cols-[minmax(100px,1fr)_120px_120px_110px_140px_120px] gap-2 border-b border-border bg-muted/40 px-3 py-2 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                    <span>Size</span>
                    <span>Selling price</span>
                    <span>MRP</span>
                    <span>Quantity</span>
                    <span>Low stock alert</span>
                    <span>Status</span>
                  </div>
                  {data.sizes.map((entry) => {
                    const sizeStatus = deriveStockStatus(
                      entry.quantity,
                      entry.lowStockThreshold,
                    );
                    return (
                      <div
                        key={entry.label}
                        className="grid grid-cols-[minmax(100px,1fr)_120px_120px_110px_140px_120px] items-center gap-2 border-b border-border/60 px-3 py-2 last:border-b-0"
                      >
                        <span className="truncate text-xs font-medium text-foreground">
                          {entry.label}
                        </span>
                        <input
                          type="number"
                          min="0"
                          value={entry.sellingPrice || ""}
                          onChange={(event) =>
                            updateSizeRow(entry.label, {
                              sellingPrice: Number(event.target.value) || 0,
                            })
                          }
                          onBlur={() => onFieldBlur?.("sizes")}
                          placeholder="0"
                          aria-label={`${entry.label} selling price`}
                          className="h-8 w-full rounded-lg border border-border bg-background px-2 text-xs text-foreground outline-none transition focus:border-primary"
                        />
                        <input
                          type="number"
                          min="0"
                          value={entry.actualPrice || ""}
                          onChange={(event) =>
                            updateSizeRow(entry.label, {
                              actualPrice: Number(event.target.value) || 0,
                            })
                          }
                          onBlur={() => onFieldBlur?.("sizes")}
                          placeholder="0"
                          aria-label={`${entry.label} MRP`}
                          className="h-8 w-full rounded-lg border border-border bg-background px-2 text-xs text-foreground outline-none transition focus:border-primary"
                        />
                        <input
                          type="number"
                          min="0"
                          value={entry.quantity || ""}
                          onChange={(event) =>
                            updateSizeRow(entry.label, {
                              quantity: Number(event.target.value) || 0,
                            })
                          }
                          placeholder="0"
                          aria-label={`${entry.label} quantity`}
                          className="h-8 w-full rounded-lg border border-border bg-background px-2 text-xs text-foreground outline-none transition focus:border-primary"
                        />
                        <input
                          type="number"
                          min="0"
                          value={entry.lowStockThreshold || ""}
                          onChange={(event) =>
                            updateSizeRow(entry.label, {
                              lowStockThreshold:
                                Number(event.target.value) || 0,
                            })
                          }
                          placeholder="5"
                          aria-label={`${entry.label} low stock alert`}
                          className="h-8 w-full rounded-lg border border-border bg-background px-2 text-xs text-foreground outline-none transition focus:border-primary"
                        />
                        <span
                          aria-readonly="true"
                          className={cn(
                            "inline-flex w-fit cursor-not-allowed items-center rounded-full px-2 py-0.5 text-[10px] font-medium",
                            stockStatusTone[sizeStatus],
                          )}
                        >
                          {stockStatusLabel[sizeStatus]}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </Section>

      <Section
        icon={Layers}
        title="Specifications"
        subtitle="Group the details, such as General or Dimensions."
      >
        <SpecificationsEditor
          value={data.specifications}
          onChange={(specifications) => onChange({ specifications })}
        />
      </Section>

      <Section
        icon={ImageIcon}
        title="Product images"
        subtitle="Up to 5 images. Drag to reorder. The first image is the cover."
      >
        <ImageUploader
          images={data.images}
          onChange={(images) => onChange({ images })}
        />
        {errors[`${errorPrefix}images`] && (
          <p className="text-xs font-medium text-destructive">
            {errors[`${errorPrefix}images`]}
          </p>
        )}
      </Section>

      {(onDuplicate || onRemove) && (
        <div className="flex items-center justify-end gap-2">
          {onDuplicate && (
            <button
              type="button"
              onClick={onDuplicate}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground transition hover:bg-muted"
            >
              <Copy className="h-3.5 w-3.5" />
              Duplicate variant
            </button>
          )}
          {onRemove && (
            <button
              type="button"
              onClick={onRemove}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium text-destructive transition hover:bg-destructive/10"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Remove variant
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/* ─────────────────────────── editors ─────────────────────────── */

function ImageUploader({
  images,
  onChange,
}: {
  images: ImageItem[];
  onChange: (images: ImageItem[]) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  const addFiles = (files: FileList | null) => {
    if (!files) return;
    const remaining = 5 - images.length;
    if (remaining <= 0) {
      toast.error("You can add up to 5 images.");
      return;
    }

    const next: ImageItem[] = [];
    for (const file of Array.from(files)) {
      if (next.length >= remaining) break;
      if (!file.type.startsWith("image/")) {
        toast.error(`${file.name} is not an image.`);
        continue;
      }
      if (file.size > 5 * 1024 * 1024) {
        toast.error(`${file.name} is larger than 5 MB.`);
        continue;
      }
      next.push({
        id: uid(),
        preview: URL.createObjectURL(file),
        file,
        isCover: false,
      });
    }

    if (next.length > 0) onChange(normalizeCover([...images, ...next]));
  };

  const onDragEnd = (result: DropResult) => {
    if (!result.destination) return;
    const next = Array.from(images);
    const [moved] = next.splice(result.source.index, 1);
    next.splice(result.destination.index, 0, moved);
    onChange(normalizeCover(next));
  };

  const remove = (index: number) =>
    onChange(normalizeCover(images.filter((_, i) => i !== index)));

  const setCover = (index: number) => {
    const next = Array.from(images);
    const [item] = next.splice(index, 1);
    next.unshift(item);
    onChange(normalizeCover(next));
  };

  return (
    <div>
      <DragDropContext onDragEnd={onDragEnd}>
        <Droppable droppableId="product-images" direction="horizontal">
          {(provided) => (
            <div
              ref={provided.innerRef}
              {...provided.droppableProps}
              className="flex gap-3 overflow-x-auto pb-2"
            >
              {images.map((image, index) => (
                <Draggable key={image.id} draggableId={image.id} index={index}>
                  {(provided, snapshot) => (
                    <div
                      ref={provided.innerRef}
                      {...provided.draggableProps}
                      className={cn(
                        "group relative h-24 w-24 shrink-0 overflow-hidden rounded-xl border-2 bg-muted",
                        snapshot.isDragging
                          ? "z-10 border-accent shadow-lg"
                          : "border-border",
                      )}
                    >
                      <div
                        {...provided.dragHandleProps}
                        className="absolute left-1 top-1 z-10 flex h-5 w-5 cursor-grab items-center justify-center rounded bg-black/50 text-white opacity-0 transition-opacity group-hover:opacity-100"
                      >
                        <GripVertical className="h-3 w-3" />
                      </div>
                      <img
                        src={image.preview}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                      <button
                        type="button"
                        aria-label="Remove image"
                        onClick={() => remove(index)}
                        className="absolute right-1 top-1 z-10 flex h-5 w-5 cursor-pointer items-center justify-center rounded-full bg-destructive text-destructive-foreground opacity-0 transition-opacity group-hover:opacity-100"
                      >
                        <X className="h-2.5 w-2.5" />
                      </button>
                      {index === 0 ? (
                        <Badge className="absolute bottom-1 left-1 bg-foreground px-1 py-0 text-[7px] text-background">
                          Cover
                        </Badge>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setCover(index)}
                          className="absolute bottom-1 right-1 cursor-pointer rounded bg-background/90 px-1.5 py-0.5 text-[7px] font-medium text-foreground opacity-0 transition-opacity group-hover:opacity-100"
                        >
                          Set cover
                        </button>
                      )}
                    </div>
                  )}
                </Draggable>
              ))}
              {provided.placeholder}

              {images.length < 5 && (
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  className="flex h-24 w-24 shrink-0 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-border bg-background transition hover:border-accent hover:bg-muted"
                >
                  <Upload className="h-4 w-4 text-muted-foreground" />
                  <span className="text-[9px] text-muted-foreground">
                    Upload
                  </span>
                </button>
              )}
            </div>
          )}
        </Droppable>
      </DragDropContext>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        className="hidden"
        onChange={(event) => {
          addFiles(event.target.files);
          event.target.value = "";
        }}
      />
      <p className="mt-1 text-[10px] text-muted-foreground">
        JPEG, PNG or WEBP. 5 MB per image. {images.length}/5 added.
      </p>
    </div>
  );
}

function SpecificationsEditor({
  value,
  onChange,
}: {
  value: SpecSection[];
  onChange: (value: SpecSection[]) => void;
}) {
  const updateSection = (sectionId: string, patch: Partial<SpecSection>) =>
    onChange(
      value.map((section) =>
        section.id === sectionId ? { ...section, ...patch } : section,
      ),
    );

  return (
    <div className="space-y-3">
      {value.map((section) => (
        <div
          key={section.id}
          className="rounded-xl border border-border bg-background p-3"
        >
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={section.name}
              onChange={(event) =>
                updateSection(section.id, { name: event.target.value })
              }
              placeholder="Section, e.g. General"
              className="flex-1 rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs font-semibold text-foreground outline-none transition focus:border-accent"
            />
            {value.length > 1 && (
              <button
                type="button"
                aria-label="Remove section"
                onClick={() =>
                  onChange(value.filter((item) => item.id !== section.id))
                }
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            )}
          </div>

          <div className="mt-2 space-y-2">
            {section.rows.map((row) => (
              <div key={row.id} className="flex items-center gap-2">
                <input
                  type="text"
                  value={row.key}
                  onChange={(event) =>
                    updateSection(section.id, {
                      rows: section.rows.map((item) =>
                        item.id === row.id
                          ? { ...item, key: event.target.value }
                          : item,
                      ),
                    })
                  }
                  placeholder="Key"
                  className="min-w-0 flex-1 rounded-lg border border-border bg-card px-2.5 py-1.5 font-mono text-[11px] text-foreground outline-none transition focus:border-accent"
                />
                <input
                  type="text"
                  value={row.value}
                  onChange={(event) =>
                    updateSection(section.id, {
                      rows: section.rows.map((item) =>
                        item.id === row.id
                          ? { ...item, value: event.target.value }
                          : item,
                      ),
                    })
                  }
                  placeholder="Value"
                  className="min-w-0 flex-1 rounded-lg border border-border bg-card px-2.5 py-1.5 font-mono text-[11px] text-foreground outline-none transition focus:border-accent"
                />
                <button
                  type="button"
                  aria-label="Remove specification"
                  onClick={() =>
                    updateSection(section.id, {
                      rows: section.rows.filter((item) => item.id !== row.id),
                    })
                  }
                  className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition hover:bg-muted"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() =>
              updateSection(section.id, {
                rows: [...section.rows, { id: uid(), key: "", value: "" }],
              })
            }
            className="mt-2 inline-flex cursor-pointer items-center gap-1 text-[11px] font-medium text-primary hover:underline"
          >
            <Plus className="h-3 w-3" />
            Add row
          </button>
        </div>
      ))}

      <button
        type="button"
        onClick={() =>
          onChange([
            ...value,
            { id: uid(), name: "", rows: [{ id: uid(), key: "", value: "" }] },
          ])
        }
        className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-dashed border-border px-3 py-1.5 text-[11px] font-medium text-muted-foreground transition hover:border-accent hover:text-foreground"
      >
        <Plus className="h-3 w-3" />
        Add section
      </button>
    </div>
  );
}

function KeyValueEditor({
  rows,
  presets,
  keyPlaceholder,
  valuePlaceholder,
  onChange,
  addLabel,
  multiline,
}: {
  rows: KeyValueRow[];
  presets: string[];
  keyPlaceholder: string;
  valuePlaceholder: string;
  onChange: (rows: KeyValueRow[]) => void;
  addLabel: string;
  multiline?: boolean;
}) {
  const available = presets.filter(
    (preset) => !rows.some((row) => row.key === preset),
  );

  return (
    <div className="space-y-2">
      {rows.map((row) => (
        <div key={row.id} className="flex items-start gap-2">
          <input
            type="text"
            list={`kv-keys-${presets.length}`}
            value={row.key}
            onChange={(event) =>
              onChange(
                rows.map((item) =>
                  item.id === row.id
                    ? { ...item, key: event.target.value }
                    : item,
                ),
              )
            }
            placeholder={keyPlaceholder}
            className="w-44 shrink-0 rounded-lg border border-border bg-background px-2.5 py-2 text-[11px] text-foreground outline-none transition focus:border-accent"
          />
          {multiline ? (
            <AutoTextarea
              value={row.value}
              onChange={(value) =>
                onChange(
                  rows.map((item) =>
                    item.id === row.id ? { ...item, value } : item,
                  ),
                )
              }
              placeholder={valuePlaceholder}
              minRows={2}
              className="flex-1"
            />
          ) : (
            <input
              type="text"
              value={row.value}
              onChange={(event) =>
                onChange(
                  rows.map((item) =>
                    item.id === row.id
                      ? { ...item, value: event.target.value }
                      : item,
                  ),
                )
              }
              placeholder={valuePlaceholder}
              className="min-w-0 flex-1 rounded-lg border border-border bg-background px-2.5 py-2 text-[11px] text-foreground outline-none transition focus:border-accent"
            />
          )}
          <button
            type="button"
            aria-label="Remove field"
            onClick={() => onChange(rows.filter((item) => item.id !== row.id))}
            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition hover:bg-muted"
          >
            <Trash2 className="h-3 w-3" />
          </button>
        </div>
      ))}

      <datalist id={`kv-keys-${presets.length}`}>
        {presets.map((preset) => (
          <option key={preset} value={preset} />
        ))}
      </datalist>

      <div className="flex flex-wrap items-center gap-2 pt-1">
        <button
          type="button"
          onClick={() => onChange([...rows, { id: uid(), key: "", value: "" }])}
          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-dashed border-border px-3 py-1.5 text-[11px] font-medium text-muted-foreground transition hover:border-accent hover:text-foreground"
        >
          <Plus className="h-3 w-3" />
          {addLabel}
        </button>
        {available.map((preset) => (
          <button
            key={preset}
            type="button"
            onClick={() =>
              onChange([...rows, { id: uid(), key: preset, value: "" }])
            }
            className="cursor-pointer rounded-full border border-border bg-card px-2.5 py-1 text-[10px] text-muted-foreground transition hover:border-accent hover:text-foreground"
          >
            + {preset}
          </button>
        ))}
      </div>
    </div>
  );
}

function CategorySelect({
  value,
  groups,
  loading,
  onChange,
}: {
  value: string;
  groups: { name: string; items: ProductCategoryOption[] }[];
  loading: boolean;
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOutside = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

  const selected = groups
    .flatMap((group) => group.items)
    .find((category) => category.id === value);

  const query = search.trim().toLowerCase();
  const filtered = query
    ? groups
        .map((group) => ({
          name: group.name,
          items: group.items.filter(
            (item) =>
              item.name.toLowerCase().includes(query) ||
              group.name.toLowerCase().includes(query),
          ),
        }))
        .filter((group) => group.items.length > 0)
    : groups;

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => !loading && setOpen((current) => !current)}
        disabled={loading}
        className={cn(
          inputClass,
          "flex cursor-pointer items-center justify-between text-left disabled:cursor-not-allowed",
          open && "border-accent ring-2 ring-accent/15",
        )}
      >
        {loading ? (
          <span className="flex items-center gap-2 text-muted-foreground">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Loading categories...
          </span>
        ) : (
          <span className={selected ? "text-foreground" : "text-muted-foreground"}>
            {selected
              ? `${selected.parentName ? `${selected.parentName} › ` : ""}${selected.name}`
              : "Select a category"}
          </span>
        )}
        <ChevronDown
          className={cn(
            "h-3.5 w-3.5 shrink-0 text-muted-foreground transition",
            open && "rotate-180",
          )}
        />
      </button>

      {open && (
        <div className="absolute z-50 mt-1 flex max-h-80 w-full flex-col overflow-hidden rounded-xl border border-border bg-popover shadow-xl shadow-black/5 dark:shadow-black/30">
          <div className="flex items-center gap-2 border-b border-border bg-muted/30 px-3 py-2">
            <Search className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search categories..."
              autoFocus
              className="w-full bg-transparent text-xs text-foreground outline-none placeholder:text-muted-foreground"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="cursor-pointer text-muted-foreground hover:text-foreground"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto">
            {filtered.length === 0 ? (
              <p className="px-4 py-6 text-center text-xs text-muted-foreground">
                No categories found
              </p>
            ) : (
              filtered.map((group) => (
                <div key={group.name}>
                  <div className="bg-muted/30 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    {group.name}
                  </div>
                  {group.items.map((category) => (
                    <button
                      key={category.id}
                      type="button"
                      onClick={() => {
                        onChange(category.id);
                        setOpen(false);
                        setSearch("");
                      }}
                      className={cn(
                        "flex w-full cursor-pointer items-center gap-1.5 px-3 py-2 text-left text-xs transition",
                        value === category.id
                          ? "bg-accent/10 font-medium text-accent-foreground"
                          : "text-foreground hover:bg-muted",
                      )}
                    >
                      {value === category.id && <Check className="h-3 w-3" />}
                      {category.name}
                    </button>
                  ))}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function BrandSelect({
  value,
  options,
  loading,
  onChange,
}: {
  value: string;
  options: { value: string; label: string }[];
  loading: boolean;
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOutside = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        setOpen(false);
        setSearch("");
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

  const query = search.trim().toLowerCase();
  const filtered = query
    ? options.filter((option) => option.label.toLowerCase().includes(query))
    : options;
  const trimmed = search.trim();
  const exact = options.find(
    (option) => option.label.toLowerCase() === query,
  );
  const showCustom = trimmed.length > 0 && !exact;

  const select = (next: string) => {
    onChange(next);
    setOpen(false);
    setSearch("");
  };

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => !loading && setOpen((current) => !current)}
        disabled={loading}
        className={cn(
          inputClass,
          "flex cursor-pointer items-center justify-between text-left disabled:cursor-not-allowed",
          open && "border-accent ring-2 ring-accent/15",
        )}
      >
        {loading ? (
          <span className="flex items-center gap-2 text-muted-foreground">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Loading brands...
          </span>
        ) : (
          <span
            className={cn(
              "truncate",
              value ? "text-foreground" : "text-muted-foreground",
            )}
          >
            {value || "Select a brand"}
          </span>
        )}
        <ChevronDown
          className={cn(
            "h-3.5 w-3.5 shrink-0 text-muted-foreground transition",
            open && "rotate-180",
          )}
        />
      </button>

      {open && (
        <div className="absolute z-50 mt-1 flex max-h-80 w-full flex-col overflow-hidden rounded-xl border border-border bg-popover shadow-xl shadow-black/5 dark:shadow-black/30">
          <div className="flex items-center gap-2 border-b border-border bg-muted/30 px-3 py-2">
            <Search className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  if (exact) select(exact.value);
                  else if (showCustom) select(trimmed);
                }
                if (event.key === "Escape") {
                  setOpen(false);
                  setSearch("");
                }
              }}
              placeholder="Search or type a new brand..."
              autoFocus
              className="w-full bg-transparent text-xs text-foreground outline-none placeholder:text-muted-foreground"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="cursor-pointer text-muted-foreground hover:text-foreground"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto">
            {filtered.length === 0 && !showCustom ? (
              <p className="px-4 py-6 text-center text-xs text-muted-foreground">
                No brands found
              </p>
            ) : (
              filtered.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => select(option.value)}
                  className={cn(
                    "flex w-full cursor-pointer items-center gap-1.5 px-3 py-2 text-left text-xs transition",
                    value === option.value
                      ? "bg-accent/10 font-medium text-accent-foreground"
                      : "text-foreground hover:bg-muted",
                  )}
                >
                  {value === option.value && <Check className="h-3 w-3" />}
                  {option.label}
                </button>
              ))
            )}
            {showCustom && (
              <button
                type="button"
                onClick={() => select(trimmed)}
                className="flex w-full cursor-pointer items-center gap-1.5 border-t border-border px-3 py-2 text-left text-xs text-foreground transition hover:bg-muted"
              >
                <Plus className="h-3 w-3 shrink-0" />
                <span className="truncate">Use “{trimmed}”</span>
                <span className="ml-auto shrink-0 text-[10px] text-muted-foreground">
                  New brand
                </span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* ─────────────────────────── layout parts ─────────────────────────── */

function AutoTextarea({
  value,
  onChange,
  placeholder,
  minRows = 2,
  maxRows = 12,
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  minRows?: number;
  maxRows?: number;
  className?: string;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    element.style.height = "auto";
    const lineHeight = 20;
    const max = maxRows * lineHeight;
    element.style.height = `${Math.min(element.scrollHeight + 2, max)}px`;
  }, [value, maxRows]);

  return (
    <textarea
      ref={ref}
      rows={minRows}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
      className={cn(inputClass, "resize-none overflow-hidden", className)}
    />
  );
}

function Section({
  icon: Icon,
  title,
  subtitle,
  children,
}: {
  icon: typeof Tag;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <Card className="overflow-visible border-border shadow-sm">
      <CardHeader className="pb-3">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Icon className="h-4 w-4" />
          </div>
          <div>
            <CardTitle className="text-sm font-semibold text-foreground">
              {title}
            </CardTitle>
            {subtitle && (
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                {subtitle}
              </p>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">{children}</CardContent>
    </Card>
  );
}

function Field({
  label,
  hint,
  error,
  required,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div data-invalid={error ? "true" : undefined}>
      <div className="flex items-baseline justify-between gap-2">
        <label className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
          {label}
          {required && <span className="ml-0.5 text-primary">*</span>}
        </label>
        {hint && (
          <span className="text-right text-[10px] text-muted-foreground/80">
            {hint}
          </span>
        )}
      </div>
      <div className="mt-1.5">{children}</div>
      {error && (
        <p className="mt-1 flex items-center gap-1 text-[10px] font-medium text-destructive">
          <AlertCircle className="h-3 w-3" />
          {error}
        </p>
      )}
    </div>
  );
}
