"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import { toast } from "sonner";
import useSWR from "swr";
import {
  AlertTriangle,
  Check,
  ExternalLink,
  FileText,
  Globe,
  Image as ImageIcon,
  Layers,
  Loader2,
  Package,
  Pencil,
  Plus,
  Save,
  ShieldCheck,
  Star,
  Tag,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { api } from "@/lib/api";
import {
  dashboardStoreKey,
  fetchDashboard,
} from "@/lib/dashboard-cache";
import {
  buildOptimisticProductRow,
  productDetailUpdatePatch,
  revalidateDashboardPathPatch,
} from "@/lib/product-cache";
import {
  useOptimisticMutation,
  type OptimisticPatch,
} from "@/lib/optimistic";
import type {
  ProductVariantDetail,
  VariantSizeStock,
} from "@/lib/dashboard-types";
import {
  deriveStockStatus,
  stockStatusLabel,
  stockStatusTone,
  type StockStatus,
} from "@/lib/stock-status";
import {
  ProductSizeChartSection,
  emptyProductSizeConfig,
  isSizeVariantType,
  type ProductSizeConfigValue,
} from "@/components/seller/dashboard/size-chart/product-size-chart-section";
import { cn } from "@/lib/utils";
import {
  productMetaTitleSuffix,
  stripProductMetaTitleSuffix,
} from "@/lib/seo";
import { useUploadProgress } from "@/stores/upload-progress-store";
import { useDashboard } from "@/stores/dashboard-store";
import { useProducts } from "./products-context";

type ReturnPeriod = 0 | 7 | 14;

interface SizeStockDraft {
  label: string;
  sku: string;
  quantity: string;
  lowStockThreshold: string;
  sellingPrice: string;
  actualPrice: string;
}

interface KeyValuePair {
  key: string;
  value: string;
}

interface SpecSection {
  name: string;
  rows: KeyValuePair[];
}

interface EditForm {
  title: string;
  brand: string;
  categoryId: string;
  description: string;
  shippingWeight: string;
  tags: string[];
  seoTitle: string;
  seoDescription: string;
  status: "DRAFT" | "PUBLISHED";
  variantType: string;
  variantValue: string;
  sku: string;
  actualPrice: string;
  sellingPrice: string;
  returnPeriodDays: ReturnPeriod;
  quantity: string;
  lowStockThreshold: string;
  samePriceForSizes: boolean;
  nestedSizeEnabled: boolean;
  sizeConfig: ProductSizeConfigValue;
  sizes: SizeStockDraft[];
  specifications: SpecSection[];
  manufacturer: KeyValuePair[];
  warranty: KeyValuePair[];
}

interface SheetImage {
  key: string;
  url: string;
  publicId?: string;
  file?: File;
}

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

// The SKU can never change, so leave it out of the comparison.
const formSnapshot = (form: EditForm, images: SheetImage[]) =>
  JSON.stringify({
    ...form,
    sku: "",
    images: images.map((image) => image.publicId ?? `new:${image.key}`),
  });

const inputClass =
  "w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground outline-none transition placeholder:text-muted-foreground/70 focus:border-primary focus:ring-2 focus:ring-primary/15";

const uid = () => Math.random().toString(36).slice(2, 10);

const money = (value: number) => value.toLocaleString("en-IN");

const getErrorMessage = (error: unknown, fallback: string) => {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.message;
    if (typeof message === "string" && message) return message;
  }
  return fallback;
};

const toReturnPeriod = (value: number): ReturnPeriod =>
  value === 0 ? 0 : value === 14 ? 14 : 7;

const manufacturerToPairs = (
  value: Record<string, Record<string, string>>,
): KeyValuePair[] => {
  const pairs: KeyValuePair[] = [];
  for (const entry of Object.values(value ?? {})) {
    for (const [key, item] of Object.entries(entry ?? {})) {
      pairs.push({ key, value: item });
    }
  }
  return pairs;
};

const pairsToRecord = (pairs: KeyValuePair[]) => {
  const record: Record<string, Record<string, string>> = {};
  pairs
    .filter((pair) => pair.key.trim() && pair.value.trim())
    .forEach((pair, index) => {
      record[String(index)] = { [pair.key.trim()]: pair.value.trim() };
    });
  return record;
};

const warrantyPairsToRecord = (pairs: KeyValuePair[]) => {
  const record: Record<string, string> = {};
  for (const pair of pairs) {
    if (pair.key.trim() && pair.value.trim()) {
      record[pair.key.trim()] = pair.value.trim();
    }
  }
  return record;
};

const specsToSections = (
  value: Record<string, Record<string, string>>,
): SpecSection[] => {
  const sections = Object.entries(value ?? {}).map(([name, rows]) => ({
    name,
    rows: Object.entries(rows ?? {}).map(([key, item]) => ({
      key,
      value: item,
    })),
  }));
  return sections.length > 0 ? sections : [{ name: "General", rows: [] }];
};

const sectionsToSpecs = (sections: SpecSection[]) => {
  const specs: Record<string, Record<string, string>> = {};
  for (const section of sections) {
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

const detailToForm = (detail: ProductVariantDetail): EditForm => {
  const sizes = (detail.sizes ?? []).map((entry) => ({
    label: entry.label,
    sku: entry.sku,
    quantity: String(entry.quantity),
    lowStockThreshold: String(entry.lowStockThreshold),
    sellingPrice: String(entry.sellingPrice),
    actualPrice: String(entry.actualPrice),
  }));

  return {
  title: detail.title,
  brand: detail.brand,
  categoryId: detail.categoryId,
  description: detail.description,
  shippingWeight: String(detail.shippingWeight),
  tags: detail.tags ?? [],
  seoTitle: stripProductMetaTitleSuffix(detail.seoTitle, detail.storeName),
  seoDescription: detail.seoDescription,
  status: detail.status === "PUBLISHED" ? "PUBLISHED" : "DRAFT",
  variantType: detail.variantType,
  variantValue: detail.variantValue,
  sku: detail.sku,
  actualPrice: String(detail.actualPrice),
  sellingPrice: String(detail.sellingPrice),
  returnPeriodDays: toReturnPeriod(detail.returnPeriodDays),
  quantity: String(detail.quantity),
  lowStockThreshold: String(detail.lowStockThreshold),
  samePriceForSizes:
    sizes.length === 0 ||
    sizes.every(
      (entry) =>
        Number(entry.sellingPrice) === detail.sellingPrice &&
        Number(entry.actualPrice) === detail.actualPrice,
    ),
  nestedSizeEnabled: Boolean(
    detail.hasVariants &&
      detail.sizeConfig?.useSizeChart &&
      !isSizeVariantType(detail.variantType) &&
      (detail.nestedSizeEnabled ?? detail.sizeConfig?.nestedSizeEnabled),
  ),
  sizeConfig:
    detail.hasVariants && detail.sizeConfig
      ? {
          useSizeChart: detail.sizeConfig.useSizeChart,
          chartId: detail.sizeConfig.chartId ?? "",
          selectedSizes: detail.sizeConfig.selectedSizes ?? [],
          subtype: detail.sizeConfig.subtype ?? "",
        }
      : { ...emptyProductSizeConfig },
  sizes,
  specifications: specsToSections(detail.specifications),
  manufacturer: manufacturerToPairs(detail.manufacturer),
  warranty: Object.entries(detail.warranty ?? {}).map(([key, value]) => ({
    key,
    value,
  })),
  };
};

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
          {label}
        </span>
        {hint && (
          <span className="text-[10px] font-normal text-muted-foreground">
            {hint}
          </span>
        )}
      </span>
      {children}
    </label>
  );
}

function Section({
  icon: Icon,
  title,
  description,
  children,
}: {
  icon: typeof Tag;
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-3 rounded-xl border border-border bg-card p-4">
      <div className="flex items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Icon className="h-4 w-4" />
        </div>
        <div>
          <h3 className="text-sm font-bold text-foreground">{title}</h3>
          {description && (
            <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
              {description}
            </p>
          )}
        </div>
      </div>
      {children}
    </section>
  );
}

export function ProductDetailSheet() {
  const {
    sheet,
    closeSheet,
    openSheet,
    categories,
    brands,
    products,
  } = useProducts();
  const activeStore = useDashboard((state) => state.activeStore);
  const runOptimisticMutation = useOptimisticMutation();
  const [form, setForm] = useState<EditForm | null>(null);
  const [images, setImages] = useState<SheetImage[]>([]);
  const [tagInput, setTagInput] = useState("");
  const [saving, setSaving] = useState(false);
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [initialSnapshot, setInitialSnapshot] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const loadedVariant = useRef<string | null>(null);
  const pendingAction = useRef<"close" | "preview" | null>(null);
  const fileInput = useRef<HTMLInputElement | null>(null);

  const open = sheet !== null;
  const variantId = sheet?.variantId ?? null;
  const mode = sheet?.mode ?? "edit";
  const detailKey =
    activeStore && variantId
      ? dashboardStoreKey(
          activeStore,
          `/dashboard/products/variants/${variantId}`,
        )
      : null;
  const { data: rawDetail, error: detailError } =
    useSWR<ProductVariantDetail>(detailKey, () =>
      fetchDashboard<ProductVariantDetail>(
        `/dashboard/products/variants/${variantId}`,
        { storeId: activeStore },
      ),
    );
  const detail =
    rawDetail && rawDetail.id === variantId ? rawDetail : null;
  const loading = Boolean(variantId) && !detail && !detailError;
  const error = Boolean(detailError) && !detail;

  useEffect(() => {
    loadedVariant.current = null;
    setForm(null);
    setImages([]);
    setTagInput("");
    setPreviewId(variantId);
    setInitialSnapshot(null);
    setConfirmOpen(false);
    pendingAction.current = null;
  }, [variantId]);

  useEffect(() => {
    if (
      !variantId ||
      !detail ||
      loadedVariant.current === variantId
    ) {
      return;
    }
    const nextForm = detailToForm(detail);
    const nextImages = detail.images.map((image) => ({
      key: image.id,
      url: image.url,
      publicId: image.publicId,
    }));
    setForm(nextForm);
    setImages(nextImages);
    setInitialSnapshot(formSnapshot(nextForm, nextImages));
    loadedVariant.current = variantId;
  }, [detail, variantId]);

  const categoryOptions = useMemo(
    () =>
      categories
        .filter((category) => category.type === "LEAF")
        .map((category) => ({
          id: category.id,
          label: category.parentName
            ? `${category.parentName} > ${category.name}`
            : category.name,
        })),
    [categories],
  );

  const update = (patch: Partial<EditForm>) =>
    setForm((current) => (current ? { ...current, ...patch } : current));

  const updateSizeConfig = (patch: Partial<ProductSizeConfigValue>) =>
    setForm((current) =>
      current
        ? { ...current, sizeConfig: { ...current.sizeConfig, ...patch } }
        : current,
    );

  const handleCategoryChange = (categoryId: string) => {
    setForm((current) =>
      current
        ? {
            ...current,
            categoryId,
            nestedSizeEnabled: false,
            sizeConfig: { ...emptyProductSizeConfig },
            sizes: [],
          }
        : current,
    );
  };

  const updateSizeRow = (label: string, patch: Partial<SizeStockDraft>) => {
    setForm((current) => {
      if (!current) return current;
      const sizes = current.sizes.map((entry) =>
        entry.label === label ? { ...entry, ...patch } : entry,
      );
      const total = sizes.reduce(
        (sum, entry) => sum + (Number(entry.quantity) || 0),
        0,
      );
      const editsPrice = "sellingPrice" in patch || "actualPrice" in patch;
      return {
        ...current,
        sizes,
        quantity: String(total),
        ...(editsPrice ? { samePriceForSizes: false } : {}),
      };
    });
  };

  const updateVariantPrice = (
    patch: Partial<Pick<EditForm, "sellingPrice" | "actualPrice">>,
  ) => {
    setForm((current) => {
      if (!current) return current;
      return {
        ...current,
        ...patch,
        ...(current.samePriceForSizes
          ? {
              sizes: current.sizes.map((entry) => ({ ...entry, ...patch })),
            }
          : {}),
      };
    });
  };

  const setSamePriceForSizes = (checked: boolean) => {
    setForm((current) => {
      if (!current) return current;
      return {
        ...current,
        samePriceForSizes: checked,
        ...(checked
          ? {
              sizes: current.sizes.map((entry) => ({
                ...entry,
                sellingPrice: current.sellingPrice,
                actualPrice: current.actualPrice,
              })),
            }
          : {}),
      };
    });
  };

  const sizeChartAvailable = Boolean(detail?.hasVariants);
  const nestedSizeEligible = Boolean(
    form && sizeChartAvailable && !isSizeVariantType(form.variantType),
  );
  const selectedSizesKey = form?.sizeConfig.selectedSizes.join("|") ?? "";
  const nestedSizesActive = Boolean(
    sizeChartAvailable &&
      form?.sizeConfig.useSizeChart &&
      form?.nestedSizeEnabled &&
      nestedSizeEligible,
  );

  useEffect(() => {
    setForm((current) => {
      if (!current) return current;
      const active = Boolean(
        sizeChartAvailable &&
          current.sizeConfig.useSizeChart &&
          current.nestedSizeEnabled &&
          !isSizeVariantType(current.variantType),
      );
      if (!active) {
        if (current.sizes.length === 0) return current;
        return { ...current, sizes: [] };
      }
      const labels = current.sizeConfig.selectedSizes;
      const existing = new Map(
        current.sizes.map((entry) => [entry.label, entry]),
      );
      const sizes = labels.map(
        (label) =>
          existing.get(label) ?? {
            label,
            sku: "",
            quantity: "0",
            lowStockThreshold: current.lowStockThreshold || "0",
            sellingPrice: current.sellingPrice || "0",
            actualPrice: current.actualPrice || "0",
          },
      );
      const total = String(
        sizes.reduce((sum, entry) => sum + (Number(entry.quantity) || 0), 0),
      );
      const same =
        sizes.length === current.sizes.length &&
        total === current.quantity &&
        sizes.every((entry, index) => {
          const previous = current.sizes[index];
          return (
            previous &&
            previous.label === entry.label &&
            previous.quantity === entry.quantity &&
            previous.lowStockThreshold === entry.lowStockThreshold &&
            previous.sellingPrice === entry.sellingPrice &&
            previous.actualPrice === entry.actualPrice
          );
        });
      if (same) return current;
      return { ...current, sizes, quantity: total };
    });
  }, [selectedSizesKey, nestedSizesActive, sizeChartAvailable]);

  const dirty = useMemo(
    () =>
      form !== null &&
      initialSnapshot !== null &&
      formSnapshot(form, images) !== initialSnapshot,
    [form, images, initialSnapshot],
  );

  const runLeave = (action: "close" | "preview") => {
    if (action === "preview") {
      if (detail) openSheet("preview", detail.id);
      return;
    }
    closeSheet();
  };

  const requestLeave = (action: "close" | "preview") => {
    if (mode === "edit" && dirty) {
      pendingAction.current = action;
      setConfirmOpen(true);
      return;
    }
    runLeave(action);
  };

  const discardChanges = () => {
    const action = pendingAction.current ?? "close";
    pendingAction.current = null;
    setConfirmOpen(false);
    runLeave(action);
  };

  const addFiles = (files: FileList | null) => {
    if (!files) return;
    const remaining = 5 - images.length;
    if (remaining <= 0) {
      toast.error("You can add up to 5 images.");
      return;
    }

    const next: SheetImage[] = [];
    for (const file of Array.from(files)) {
      if (next.length >= remaining) break;
      if (!file.type.startsWith("image/")) {
        toast.error(`${file.name} is not an image.`);
        continue;
      }
      if (file.size > MAX_IMAGE_BYTES) {
        toast.error(`${file.name} is larger than 5 MB.`);
        continue;
      }
      next.push({ key: uid(), url: URL.createObjectURL(file), file });
    }

    if (next.length > 0) setImages((current) => [...current, ...next]);
  };

  const handleSave = async () => {
    if (!form || !variantId || !activeStore || saving) return;

    if (!form.title.trim()) return toast.error("Add a product title.");
    if (!form.brand.trim()) return toast.error("Add a brand name.");
    if (!form.categoryId) return toast.error("Select a category.");
    if (!Number(form.sellingPrice)) {
      return toast.error("Add a selling price.");
    }
    if (sizeChartAvailable && form.sizeConfig.useSizeChart) {
      if (!form.sizeConfig.chartId) {
        return toast.error("Select a size chart.");
      }
      if (form.sizeConfig.selectedSizes.length === 0) {
        return toast.error("Select at least one available size.");
      }
    }
    if (nestedSizesActive) {
      for (const label of form.sizeConfig.selectedSizes) {
        const entry = form.sizes.find((row) => row.label === label);
        const sellingPrice = Number(entry?.sellingPrice) || 0;
        const actualPrice = Number(entry?.actualPrice) || 0;
        if (sellingPrice <= 0) {
          return toast.error(`Add a selling price for size ${label}.`);
        }
        if (actualPrice > 0 && actualPrice < sellingPrice) {
          return toast.error(
            `MRP for size ${label} must be at least its selling price.`,
          );
        }
      }
    }

    setSaving(true);

    const uploadProgress = useUploadProgress.getState();
    const hasFiles = images.some((image) => image.file);
    if (hasFiles) uploadProgress.start("Saving product");

    try {
      const activeNested = nestedSizesActive;
      const sizeStock = activeNested
        ? form.sizeConfig.selectedSizes.map((label) => {
            const entry = form.sizes.find((row) => row.label === label);
            return {
              label,
              quantity: Number(entry?.quantity) || 0,
              lowStockThreshold: Number(entry?.lowStockThreshold) || 0,
              sellingPrice: Number(entry?.sellingPrice) || 0,
              actualPrice: Number(entry?.actualPrice) || 0,
            };
          })
        : [];
      const quantity = activeNested
        ? sizeStock.reduce((sum, entry) => sum + entry.quantity, 0)
        : Number(form.quantity) || 0;
      const sizeConfig = sizeChartAvailable && form.sizeConfig.useSizeChart
        ? {
            useSizeChart: true,
            chartId: form.sizeConfig.chartId,
            selectedSizes: form.sizeConfig.selectedSizes,
            nestedSizeEnabled: activeNested,
            ...(form.sizeConfig.subtype
              ? { subtype: form.sizeConfig.subtype }
              : {}),
          }
        : {
            useSizeChart: false,
            selectedSizes: [] as string[],
            nestedSizeEnabled: false,
          };

      const payload = {
        title: form.title.trim(),
        brand: form.brand.trim(),
        categoryId: form.categoryId,
        description: form.description.trim(),
        shippingWeight: Number(form.shippingWeight) || 0,
        tags: form.tags,
        seoTitle: stripProductMetaTitleSuffix(
          form.seoTitle,
          detail?.storeName,
        ),
        seoDescription: form.seoDescription.trim(),
        status: form.status,
        variantType: form.variantType.trim(),
        variantValue: form.variantValue.trim(),
        nestedSizeEnabled: activeNested,
        actualPrice: Number(form.actualPrice) || 0,
        sellingPrice: Number(form.sellingPrice) || 0,
        returnPeriodDays: form.returnPeriodDays,
        quantity,
        lowStockThreshold: Number(form.lowStockThreshold) || 0,
        sizeConfig,
        ...(activeNested ? { sizes: sizeStock } : {}),
        specifications: sectionsToSpecs(form.specifications),
        manufacturer: pairsToRecord(form.manufacturer),
        warranty: warrantyPairsToRecord(form.warranty),
        keepImages: images
          .filter((image) => image.publicId)
          .map((image) => image.publicId as string),
      };

      const body = new FormData();
      body.append("productData", JSON.stringify(payload));
      images
        .filter((image) => image.file)
        .forEach((image) => body.append("images", image.file as File));

      const previousRow = products.find(
        (row) => row.id === variantId,
      );
      const patches: OptimisticPatch<any, unknown>[] = [];
      if (previousRow) {
        const selectedCategory = categories.find(
          (category) => category.id === payload.categoryId,
        );
        const optimisticSizes: VariantSizeStock[] = activeNested
          ? sizeStock.map((entry, index) => ({
              label: entry.label,
              sku:
                form.sizes.find((row) => row.label === entry.label)?.sku ||
                previousRow.sizes?.find((row) => row.label === entry.label)
                  ?.sku ||
                "",
              quantity: entry.quantity,
              lowStockThreshold: entry.lowStockThreshold,
              variantStatus: deriveStockStatus(
                entry.quantity,
                entry.lowStockThreshold,
              ),
              sortOrder: index,
              sellingPrice: entry.sellingPrice,
              actualPrice: entry.actualPrice,
            }))
          : [];
        const optimisticRow = buildOptimisticProductRow(previousRow, {
          title: payload.title,
          brand: payload.brand,
          categoryId: payload.categoryId,
          categoryName:
            selectedCategory?.name ?? previousRow.categoryName,
          categoryGroupName:
            selectedCategory?.parentName ??
            previousRow.categoryGroupName,
          variantValue: payload.variantValue,
          sellingPrice: payload.sellingPrice,
          actualPrice: payload.actualPrice,
          quantity: payload.quantity,
          lowStockThreshold: payload.lowStockThreshold,
          status: payload.status,
          sizes: optimisticSizes,
        });
        patches.push(
          productDetailUpdatePatch(
            activeStore,
            previousRow,
            optimisticRow,
          ),
        );
      } else {
        patches.push(
          revalidateDashboardPathPatch(activeStore, "/dashboard/products"),
        );
      }
      patches.push(
        revalidateDashboardPathPatch(
          activeStore,
          `/dashboard/products/variants/${variantId}`,
        ),
        revalidateDashboardPathPatch(
          activeStore,
          "/dashboard/products/options",
        ),
        revalidateDashboardPathPatch(activeStore, "/dashboard/inventory"),
        revalidateDashboardPathPatch(activeStore, "/dashboard/discounts"),
        ...(detail?.variants ?? [])
          .filter((variant) => variant.id !== variantId)
          .map((variant) =>
            revalidateDashboardPathPatch(
              activeStore,
              `/dashboard/products/variants/${variant.id}`,
            ),
          ),
      );

      await runOptimisticMutation<unknown, any>({
        request: async () => {
          const response = await api.patch(
            `/dashboard/products/variants/${variantId}`,
            body,
            {
              headers: { "Content-Type": "multipart/form-data" },
              onUploadProgress: (event) => {
                if (!event.total) return;
                uploadProgress.setProgress(
                  Math.round((event.loaded / event.total) * 90),
                );
              },
            },
          );
          if (hasFiles) uploadProgress.finish();
          return response.data;
        },
        patches,
      });

      toast.success("Product updated.");
      closeSheet();
    } catch (saveError) {
      if (hasFiles) uploadProgress.finish();
      toast.error(
        getErrorMessage(saveError, "Could not save the product. Try again."),
      );
    } finally {
      setSaving(false);
    }
  };

  const addTag = () => {
    if (!form) return;
    const value = tagInput.trim();
    if (!value || form.tags.includes(value)) return;
    update({ tags: [...form.tags, value] });
    setTagInput("");
  };

  const previewVariant =
    detail?.variants.find((row) => row.id === previewId) ?? detail?.variants[0];

  const derivedStatus: StockStatus = deriveStockStatus(
    Number(form?.quantity) || 0,
    Number(form?.lowStockThreshold) || 0,
  );

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (!next) requestLeave("close");
      }}
    >
      <SheetContent className="w-full overflow-hidden p-0 sm:max-w-[46rem]">
        <SheetHeader className="border-b border-border">
          <SheetTitle className="truncate">
            {loading
              ? "Loading product..."
              : mode === "edit"
                ? "Edit product"
                : "Preview product"}
          </SheetTitle>
          <SheetDescription className="truncate">
            {detail
              ? `${detail.title}${detail.variantValue ? ` · ${detail.variantValue}` : ""}`
              : "Product details"}
          </SheetDescription>
        </SheetHeader>

        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          {loading ? (
            <div className="flex items-center gap-2 py-16 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading product...
            </div>
          ) : error || !detail || !form ? (
            <p className="py-16 text-center text-sm text-muted-foreground">
              Could not load this product. Close the sheet and try again.
            </p>
          ) : mode === "preview" ? (
            <PreviewPanel
              detail={detail}
              variantId={previewId ?? detail.id}
              onSelectVariant={setPreviewId}
              variant={previewVariant}
            />
          ) : (
            <div className="space-y-4">
              <Section
                icon={Package}
                title="Product details"
                description="These fields belong to the whole product group."
              >
                <Field label="Product title">
                  <input
                    value={form.title}
                    onChange={(event) => update({ title: event.target.value })}
                    className={inputClass}
                  />
                </Field>

                <Field label="Description">
                  <textarea
                    value={form.description}
                    onChange={(event) =>
                      update({ description: event.target.value })
                    }
                    rows={3}
                    className={inputClass}
                  />
                </Field>

                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Brand">
                    <input
                      list="product-sheet-brands"
                      value={form.brand}
                      onChange={(event) => update({ brand: event.target.value })}
                      className={inputClass}
                    />
                    <datalist id="product-sheet-brands">
                      {brands.map((brand) => (
                        <option key={brand} value={brand} />
                      ))}
                    </datalist>
                  </Field>

                  <Field label="Category">
                    <select
                      value={form.categoryId}
                      onChange={(event) =>
                        handleCategoryChange(event.target.value)
                      }
                      className={`${inputClass} cursor-pointer`}
                    >
                      <option value="">Select a category</option>
                      {categoryOptions.map((category) => (
                        <option key={category.id} value={category.id}>
                          {category.label}
                        </option>
                      ))}
                    </select>
                  </Field>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Shipping weight (kg)">
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={form.shippingWeight}
                      onChange={(event) =>
                        update({ shippingWeight: event.target.value })
                      }
                      className={inputClass}
                    />
                  </Field>

                  <Field label="Product status" hint="Draft stays hidden.">
                    <select
                      value={form.status}
                      onChange={(event) =>
                        update({
                          status: event.target.value as "DRAFT" | "PUBLISHED",
                        })
                      }
                      className={`${inputClass} cursor-pointer`}
                    >
                      <option value="PUBLISHED">Published</option>
                      <option value="DRAFT">Draft</option>
                    </select>
                  </Field>
                </div>

                <Field label="Tags" hint="Press Enter to add.">
                  <div className="flex gap-2">
                    <input
                      value={tagInput}
                      onChange={(event) => setTagInput(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter") {
                          event.preventDefault();
                          addTag();
                        }
                      }}
                      className={`${inputClass} flex-1`}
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
                        <span
                          key={tag}
                          className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[10px] text-foreground"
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
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </Field>
              </Section>

              {sizeChartAvailable && (
                <ProductSizeChartSection
                  categoryId={form.categoryId}
                  categoryLabel={
                    categoryOptions.find(
                      (category) => category.id === form.categoryId,
                    )?.label ?? detail.categoryName
                  }
                  brand={form.brand}
                  value={form.sizeConfig}
                  onChange={updateSizeConfig}
                  nestedSizeEnabled={Boolean(
                    form.nestedSizeEnabled && nestedSizeEligible,
                  )}
                  onNestedSizeEnabledChange={(enabled) =>
                    update({ nestedSizeEnabled: enabled })
                  }
                  variantType={form.variantType}
                  savedChart={detail.sizeConfig?.chart ?? null}
                />
              )}

              <Section
                icon={Globe}
                title="Search engine listing"
                description="How this product looks in search results."
              >
                <Field
                  label="Meta title"
                  hint={`${form.seoTitle.length}/200`}
                >
                  <div className="flex items-stretch overflow-hidden rounded-xl border border-border bg-background focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/15">
                    <input
                      value={form.seoTitle}
                      onChange={(event) =>
                        update({ seoTitle: event.target.value.slice(0, 200) })
                      }
                      placeholder={form.title || "Product title"}
                      className="min-w-0 flex-1 bg-transparent px-3.5 py-2.5 text-sm text-foreground outline-none placeholder:text-muted-foreground/70"
                    />
                    <span className="flex shrink-0 items-center border-l border-border bg-muted/60 px-3 text-xs font-medium text-muted-foreground">
                      {productMetaTitleSuffix(detail?.storeName)}
                    </span>
                  </div>
                </Field>
                <Field
                  label="Meta description"
                  hint={`${form.seoDescription.length}/500`}
                >
                  <textarea
                    value={form.seoDescription}
                    onChange={(event) =>
                      update({
                        seoDescription: event.target.value.slice(0, 500),
                      })
                    }
                    rows={2}
                    className={inputClass}
                  />
                </Field>
              </Section>

              <Section
                icon={Tag}
                title="Variant details"
                description="The value buyers pick, the price, the SKU and the stock."
              >
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Variant type">
                    <input
                      value={form.variantType}
                      onChange={(event) => {
                        const variantType = event.target.value;
                        update({
                          variantType,
                          ...(isSizeVariantType(variantType)
                            ? { nestedSizeEnabled: false, sizes: [] }
                            : {}),
                        });
                      }}
                      placeholder="e.g. Storage"
                      className={inputClass}
                    />
                  </Field>
                  <Field label="Variant value">
                    <input
                      value={form.variantValue}
                      onChange={(event) =>
                        update({ variantValue: event.target.value })
                      }
                      placeholder="e.g. 128 GB"
                      className={inputClass}
                    />
                  </Field>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="MRP / actual price (₹)">
                    <input
                      type="number"
                      min="0"
                      value={form.actualPrice}
                      onChange={(event) =>
                        updateVariantPrice({ actualPrice: event.target.value })
                      }
                      className={inputClass}
                    />
                  </Field>
                  <Field label="Selling price (₹)">
                    <input
                      type="number"
                      min="0"
                      value={form.sellingPrice}
                      onChange={(event) =>
                        updateVariantPrice({ sellingPrice: event.target.value })
                      }
                      className={inputClass}
                    />
                  </Field>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="SKU" hint="Cannot be changed.">
                    <input
                      value={form.sku}
                      readOnly
                      aria-readonly="true"
                      tabIndex={-1}
                      className={`${inputClass} cursor-not-allowed border-dashed bg-muted text-muted-foreground focus:border-border focus:ring-0`}
                    />
                  </Field>
                  <Field label="Stock status" hint="Calculated automatically.">
                    <div
                      aria-readonly="true"
                      className={`${inputClass} flex cursor-not-allowed items-center justify-between bg-muted/50`}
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

                <div className="grid gap-3 sm:grid-cols-2">
                  <Field
                    label="Quantity"
                    hint={
                      nestedSizesActive
                        ? "Calculated from the size stock below."
                        : undefined
                    }
                  >
                    {nestedSizesActive ? (
                      <div
                        aria-readonly="true"
                        className={`${inputClass} flex cursor-not-allowed items-center justify-between bg-muted/50`}
                      >
                        <span className="text-sm font-semibold text-foreground">
                          {form.quantity}
                        </span>
                        <span className="text-[10px] text-muted-foreground">
                          Sum of sizes
                        </span>
                      </div>
                    ) : (
                      <input
                        type="number"
                        min="0"
                        value={form.quantity}
                        onChange={(event) =>
                          update({ quantity: event.target.value })
                        }
                        className={inputClass}
                      />
                    )}
                  </Field>
                  <Field
                    label="Low stock alert"
                    hint={
                      nestedSizesActive
                        ? "Default for newly added sizes."
                        : undefined
                    }
                  >
                    <input
                      type="number"
                      min="0"
                      value={form.lowStockThreshold}
                      onChange={(event) =>
                        update({ lowStockThreshold: event.target.value })
                      }
                      className={inputClass}
                    />
                  </Field>
                </div>

                {nestedSizesActive && (
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                        Size-level price & stock
                      </span>
                      <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-primary">
                        Nested
                      </span>
                    </div>
                    <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-border bg-muted/30 px-3 py-2.5">
                      <input
                        type="checkbox"
                        checked={form.samePriceForSizes}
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
                          Copies the variant selling price and MRP to every
                          selected size. Editing a size price turns this off.
                        </span>
                      </span>
                    </label>
                    {form.sizes.length === 0 ? (
                      <p className="rounded-xl border border-dashed border-border bg-muted/30 px-3 py-3 text-[11px] text-muted-foreground">
                        Select at least one available size in the Size Chart
                        section to add size-level price and stock.
                      </p>
                    ) : (
                      <div className="overflow-x-auto rounded-xl border border-border">
                        <div className="min-w-[960px]">
                          <div className="grid grid-cols-[minmax(70px,0.7fr)_minmax(160px,1.2fr)_120px_120px_110px_140px_120px] gap-2 border-b border-border bg-muted/40 px-3 py-2 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                            <span>Size</span>
                            <span>SKU</span>
                            <span>Selling price</span>
                            <span>MRP</span>
                            <span>Quantity</span>
                            <span>Low stock alert</span>
                            <span>Status</span>
                          </div>
                          {form.sizes.map((entry) => {
                            const sizeStatus = deriveStockStatus(
                              Number(entry.quantity) || 0,
                              Number(entry.lowStockThreshold) || 0,
                            );
                            return (
                              <div
                                key={entry.label}
                                className="grid grid-cols-[minmax(70px,0.7fr)_minmax(160px,1.2fr)_120px_120px_110px_140px_120px] items-center gap-2 border-b border-border/60 px-3 py-2 last:border-b-0"
                              >
                                <span className="truncate text-xs font-medium text-foreground">
                                  {entry.label}
                                </span>
                                <span
                                  title={entry.sku || "Generated after save"}
                                  className={`truncate font-mono text-[11px] ${
                                    entry.sku
                                      ? "text-muted-foreground"
                                      : "italic text-muted-foreground/70"
                                  }`}
                                >
                                  {entry.sku || "Generated after save"}
                                </span>
                                <input
                                  type="number"
                                  min="0"
                                  value={entry.sellingPrice}
                                  onChange={(event) =>
                                    updateSizeRow(entry.label, {
                                      sellingPrice: event.target.value,
                                    })
                                  }
                                  aria-label={`${entry.label} selling price`}
                                  className="h-8 w-full rounded-lg border border-border bg-background px-2 text-xs text-foreground outline-none transition focus:border-primary"
                                />
                                <input
                                  type="number"
                                  min="0"
                                  value={entry.actualPrice}
                                  onChange={(event) =>
                                    updateSizeRow(entry.label, {
                                      actualPrice: event.target.value,
                                    })
                                  }
                                  aria-label={`${entry.label} MRP`}
                                  className="h-8 w-full rounded-lg border border-border bg-background px-2 text-xs text-foreground outline-none transition focus:border-primary"
                                />
                                <input
                                  type="number"
                                  min="0"
                                  value={entry.quantity}
                                  onChange={(event) =>
                                    updateSizeRow(entry.label, {
                                      quantity: event.target.value,
                                    })
                                  }
                                  aria-label={`${entry.label} quantity`}
                                  className="h-8 w-full rounded-lg border border-border bg-background px-2 text-xs text-foreground outline-none transition focus:border-primary"
                                />
                                <input
                                  type="number"
                                  min="0"
                                  value={entry.lowStockThreshold}
                                  onChange={(event) =>
                                    updateSizeRow(entry.label, {
                                      lowStockThreshold: event.target.value,
                                    })
                                  }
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

                <Field label="Return period">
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
                        onClick={() =>
                          update({ returnPeriodDays: option.value })
                        }
                        className={`cursor-pointer rounded-xl border px-3 py-2 text-xs font-medium transition ${form.returnPeriodDays === option.value
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-card text-foreground hover:bg-muted"
                          }`}
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>
                </Field>
              </Section>

              <Section
                icon={ImageIcon}
                title="Product images"
                description="Up to 5 images. The first image is the cover."
              >
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                  {images.map((image, index) => (
                    <div
                      key={image.key}
                      className="group relative aspect-square overflow-hidden rounded-lg border border-border bg-muted"
                    >
                      <img
                        src={image.url}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                      {index === 0 && (
                        <span className="absolute left-1 top-1 rounded bg-foreground px-1 py-0.5 text-[8px] font-bold text-background">
                          COVER
                        </span>
                      )}
                      <button
                        type="button"
                        aria-label="Remove image"
                        onClick={() =>
                          setImages((current) =>
                            current.filter((row) => row.key !== image.key),
                          )
                        }
                        className="absolute right-1 top-1 flex h-5 w-5 cursor-pointer items-center justify-center rounded-full bg-background/90 text-destructive opacity-0 transition group-hover:opacity-100"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                      {index > 0 && (
                        <button
                          type="button"
                          aria-label="Make cover"
                          onClick={() =>
                            setImages((current) => {
                              const next = [...current];
                              const [moved] = next.splice(index, 1);
                              return [moved, ...next];
                            })
                          }
                          className="absolute bottom-1 right-1 flex h-5 w-5 cursor-pointer items-center justify-center rounded-full bg-background/90 text-foreground opacity-0 transition group-hover:opacity-100"
                        >
                          <Star className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  ))}

                  {images.length < 5 && (
                    <button
                      type="button"
                      onClick={() => fileInput.current?.click()}
                      className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-border bg-background text-muted-foreground transition hover:bg-muted/50"
                    >
                      <Upload className="h-4 w-4" />
                      <span className="text-[9px] font-medium">Add image</span>
                    </button>
                  )}
                </div>

                <input
                  ref={fileInput}
                  type="file"
                  accept="image/*"
                  multiple
                  hidden
                  onChange={(event) => {
                    addFiles(event.target.files);
                    event.target.value = "";
                  }}
                />
                <p className="text-[10px] text-muted-foreground">
                  JPEG, PNG or WEBP. Maximum 5 MB for each image.
                </p>
              </Section>

              <Section
                icon={Layers}
                title="Specifications"
                description="Group the details, such as General or Dimensions."
              >
                <div className="space-y-3">
                  {form.specifications.map((section, sectionIndex) => (
                    <div
                      key={`${section.name}-${sectionIndex}`}
                      className="space-y-2 rounded-lg border border-border bg-background p-3"
                    >
                      <input
                        value={section.name}
                        onChange={(event) =>
                          update({
                            specifications: form.specifications.map(
                              (row, index) =>
                                index === sectionIndex
                                  ? { ...row, name: event.target.value }
                                  : row,
                            ),
                          })
                        }
                        placeholder="Section name"
                        className={`${inputClass} text-xs font-semibold`}
                      />

                      {section.rows.map((row, rowIndex) => (
                        <div
                          key={rowIndex}
                          className="flex items-center gap-2"
                        >
                          <input
                            value={row.key}
                            onChange={(event) =>
                              update({
                                specifications: form.specifications.map(
                                  (item, index) =>
                                    index === sectionIndex
                                      ? {
                                        ...item,
                                        rows: item.rows.map((cell, cellIndex) =>
                                          cellIndex === rowIndex
                                            ? {
                                              ...cell,
                                              key: event.target.value,
                                            }
                                            : cell,
                                        ),
                                      }
                                      : item,
                                ),
                              })
                            }
                            placeholder="Field"
                            className={`${inputClass} flex-1 text-xs`}
                          />
                          <input
                            value={row.value}
                            onChange={(event) =>
                              update({
                                specifications: form.specifications.map(
                                  (item, index) =>
                                    index === sectionIndex
                                      ? {
                                        ...item,
                                        rows: item.rows.map((cell, cellIndex) =>
                                          cellIndex === rowIndex
                                            ? {
                                              ...cell,
                                              value: event.target.value,
                                            }
                                            : cell,
                                        ),
                                      }
                                      : item,
                                ),
                              })
                            }
                            placeholder="Value"
                            className={`${inputClass} flex-1 text-xs`}
                          />
                          <button
                            type="button"
                            aria-label="Remove row"
                            onClick={() =>
                              update({
                                specifications: form.specifications.map(
                                  (item, index) =>
                                    index === sectionIndex
                                      ? {
                                        ...item,
                                        rows: item.rows.filter(
                                          (_, cellIndex) =>
                                            cellIndex !== rowIndex,
                                        ),
                                      }
                                      : item,
                                ),
                              })
                            }
                            className="cursor-pointer text-muted-foreground hover:text-destructive"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}

                      <button
                        type="button"
                        onClick={() =>
                          update({
                            specifications: form.specifications.map(
                              (item, index) =>
                                index === sectionIndex
                                  ? {
                                    ...item,
                                    rows: [
                                      ...item.rows,
                                      { key: "", value: "" },
                                    ],
                                  }
                                  : item,
                            ),
                          })
                        }
                        className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-medium text-primary hover:underline"
                      >
                        <Plus className="h-3 w-3" /> Add field
                      </button>
                    </div>
                  ))}

                  <button
                    type="button"
                    onClick={() =>
                      update({
                        specifications: [
                          ...form.specifications,
                          { name: "", rows: [{ key: "", value: "" }] },
                        ],
                      })
                    }
                    className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-medium text-primary hover:underline"
                  >
                    <Plus className="h-3 w-3" /> Add section
                  </button>
                </div>
              </Section>

              <Section
                icon={ShieldCheck}
                title="Manufacturer"
                description="Shown on the marketplace product page."
              >
                <KeyValueEditor
                  pairs={form.manufacturer}
                  keyPlaceholder="Field name"
                  onChange={(manufacturer) => update({ manufacturer })}
                />
              </Section>

              <Section icon={FileText} title="Warranty">
                <KeyValueEditor
                  pairs={form.warranty}
                  keyPlaceholder="Warranty field"
                  onChange={(warranty) => update({ warranty })}
                />
              </Section>
            </div>
          )}
        </div>

        {detail && form && mode === "edit" && (
          <div className="flex items-center justify-end gap-2 border-t border-border bg-card p-4">
            <button
              type="button"
              onClick={() => requestLeave("close")}
              disabled={saving}
              className="cursor-pointer rounded-xl border border-border bg-card px-4 py-2.5 text-xs font-medium text-foreground transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => requestLeave("preview")}
              disabled={saving}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-2.5 text-xs font-medium text-foreground transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ExternalLink className="h-3.5 w-3.5" /> Preview
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-xs font-semibold text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="h-3.5 w-3.5" />
              )}
              {saving ? "Saving..." : "Save changes"}
            </button>
          </div>
        )}

        {detail && mode === "preview" && (
          <div className="flex items-center justify-end gap-2 border-t border-border bg-card p-4">
            <button
              type="button"
              onClick={() => requestLeave("close")}
              className="cursor-pointer rounded-xl border border-border bg-card px-4 py-2.5 text-xs font-medium text-foreground transition hover:bg-muted"
            >
              Close
            </button>
            <button
              type="button"
              onClick={() => openSheet("edit", detail.id)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-xs font-semibold text-primary-foreground transition hover:opacity-90"
            >
              <Pencil className="h-3.5 w-3.5" /> Edit product
            </button>
          </div>
        )}

        {confirmOpen && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-background/60 p-6 backdrop-blur-sm">
            <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-5 text-card-foreground shadow-2xl">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-foreground" />
                  <h3 className="text-base font-bold text-foreground">
                    Discard changes?
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    pendingAction.current = null;
                    setConfirmOpen(false);
                  }}
                  aria-label="Close confirmation"
                  className="cursor-pointer rounded-lg p-1 text-muted-foreground transition hover:bg-muted hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                You have unsaved changes. If you close now, your edits will be
                lost.
              </p>
              <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={discardChanges}
                  className="cursor-pointer rounded-xl border border-border bg-card px-4 py-2.5 text-xs font-semibold text-foreground transition hover:bg-muted"
                >
                  Discard changes
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmOpen(false);
                    void handleSave();
                  }}
                  disabled={saving}
                  className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-xs font-semibold text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Save className="h-3.5 w-3.5" />
                  )}
                  {saving ? "Saving..." : "Save changes"}
                </button>
              </div>
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}

function KeyValueEditor({
  pairs,
  keyPlaceholder,
  onChange,
}: {
  pairs: KeyValuePair[];
  keyPlaceholder: string;
  onChange: (pairs: KeyValuePair[]) => void;
}) {
  return (
    <div className="space-y-2">
      {pairs.map((pair, index) => (
        <div key={index} className="flex items-center gap-2">
          <input
            value={pair.key}
            onChange={(event) =>
              onChange(
                pairs.map((row, rowIndex) =>
                  rowIndex === index ? { ...row, key: event.target.value } : row,
                ),
              )
            }
            placeholder={keyPlaceholder}
            className={`${inputClass} flex-1 text-xs`}
          />
          <input
            value={pair.value}
            onChange={(event) =>
              onChange(
                pairs.map((row, rowIndex) =>
                  rowIndex === index
                    ? { ...row, value: event.target.value }
                    : row,
                ),
              )
            }
            placeholder="Value"
            className={`${inputClass} flex-1 text-xs`}
          />
          <button
            type="button"
            aria-label="Remove field"
            onClick={() => onChange(pairs.filter((_, rowIndex) => rowIndex !== index))}
            className="cursor-pointer text-muted-foreground hover:text-destructive"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={() => onChange([...pairs, { key: "", value: "" }])}
        className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-medium text-primary hover:underline"
      >
        <Plus className="h-3 w-3" /> Add field
      </button>
    </div>
  );
}

function PreviewPanel({
  detail,
  variantId,
  variant,
  onSelectVariant,
}: {
  detail: ProductVariantDetail;
  variantId: string;
  variant?: ProductVariantDetail["variants"][number];
  onSelectVariant: (id: string) => void;
}) {
  const [activeImage, setActiveImage] = useState(0);

  useEffect(() => {
    setActiveImage(0);
  }, [variantId]);

  const images = variant?.images ?? [];
  const shownImage = images[activeImage] ?? images[0];

  const specs = useMemo(() => {
    const rows: { key: string; value: string }[] = [];
    for (const section of Object.values(variant?.specifications ?? {})) {
      for (const [key, value] of Object.entries(section ?? {})) {
        rows.push({ key, value });
        if (rows.length >= 6) break;
      }
      if (rows.length >= 6) break;
    }
    return rows;
  }, [variant?.specifications]);

  const sellingPrice = variant?.sellingPrice ?? 0;
  const actualPrice = variant?.actualPrice ?? 0;
  const discount =
    actualPrice > sellingPrice
      ? Math.round((1 - sellingPrice / actualPrice) * 100)
      : 0;
  const inStock =
    Boolean(variant) &&
    deriveStockStatus(
      variant!.quantity,
      variant!.lowStockThreshold ?? 5,
    ) !== "OUT_OF_STOCK";
  const categoryLabel = detail.categoryGroupName
    ? `${detail.categoryGroupName} › ${detail.categoryName}`
    : detail.categoryName;

  return (
    <div className="mx-auto max-w-md space-y-3">
      <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
        <ImageIcon className="h-3 w-3 text-primary" />
        Live marketplace preview
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
        <div className="space-y-2.5 p-4">
          <p className="flex items-center gap-1 truncate text-[10px] text-muted-foreground">
            <span>Marketplace</span>
            <span className="opacity-50">›</span>
            <span className="truncate">{categoryLabel}</span>
          </p>

          <div className="relative aspect-square w-full overflow-hidden rounded-xl border border-border bg-muted">
            {shownImage ? (
              <img
                src={shownImage.url}
                alt=""
                className="absolute inset-0 h-full w-full object-cover"
              />
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 text-muted-foreground">
                <ImageIcon className="h-7 w-7 opacity-60" />
                <span className="text-[10px]">No image yet</span>
              </div>
            )}
            {discount > 0 && (
              <span className="absolute left-3 top-3 rounded-full bg-foreground px-2 py-0.5 text-[10px] font-semibold text-background">
                {discount}% OFF
              </span>
            )}
            {!inStock && sellingPrice > 0 && (
              <span className="absolute right-3 top-3 rounded-full bg-background/95 px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                Out of stock
              </span>
            )}
          </div>

          {images.length > 1 && (
            <div className="grid grid-cols-5 gap-2">
              {images.map((image, index) => (
                <button
                  key={image.id}
                  type="button"
                  onClick={() => setActiveImage(index)}
                  className={`relative aspect-square overflow-hidden rounded-lg border bg-muted transition ${index === activeImage
                    ? "border-foreground"
                    : "border-border hover:border-foreground/40"
                    }`}
                >
                  <img
                    src={image.url}
                    alt=""
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}

          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
            {detail.brand || "Brand"}
          </p>
          <p className="text-base font-semibold leading-snug text-foreground">
            {detail.title}
            {variant?.variantValue ? ` - ${variant.variantValue}` : ""}
          </p>

          <div className="flex items-center gap-1.5 text-[11px]">
            <span className="inline-flex items-center gap-0.5">
              {[1, 2, 3, 4, 5].map((star) => (
                <Star key={star} className="h-3 w-3 text-foreground/20" />
              ))}
            </span>
            <span className="font-medium text-foreground">New</span>
            <span className="text-muted-foreground">No reviews yet</span>
          </div>

          <div>
            <div className="flex flex-wrap items-end gap-2">
              <span className="text-2xl font-bold tracking-tight text-foreground">
                ₹{money(sellingPrice)}
              </span>
              {actualPrice > sellingPrice && (
                <>
                  <span className="mb-1 text-sm text-muted-foreground line-through">
                    ₹{money(actualPrice)}
                  </span>
                  <span className="mb-1 rounded-full bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-medium text-amber-600 dark:text-amber-400">
                    Save ₹{money(actualPrice - sellingPrice)}
                  </span>
                </>
              )}
            </div>
            <p className="mt-0.5 text-[10px] text-muted-foreground">
              Inclusive of all taxes
            </p>
          </div>

          {detail.variants.length > 1 && (
            <div className="flex flex-wrap gap-1.5">
              {detail.variants.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectVariant(item.id)}
                  className={`rounded-full border px-2.5 py-1 text-[11px] transition ${item.id === variantId
                    ? "border-foreground bg-foreground text-background"
                    : "border-border text-muted-foreground hover:border-foreground/40 hover:text-foreground"
                    }`}
                >
                  {item.variantValue || "Default"}
                </button>
              ))}
            </div>
          )}

          <div className="flex items-center gap-1.5 text-[11px]">
            <span
              className={`h-1.5 w-1.5 rounded-full ${inStock ? "bg-emerald-500" : "bg-red-500"
                }`}
            />
            <span
              className={
                inStock
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-red-600 dark:text-red-400"
              }
            >
              {inStock
                ? (variant?.quantity ?? 0) <= 10
                  ? `Only ${variant?.quantity} left in stock`
                  : "In stock"
                : "Out of stock"}
            </span>
          </div>

          {(variant?.sizes?.length ?? 0) > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {variant!.sizes!.map((entry) => {
                const sizeStatus = deriveStockStatus(
                  entry.quantity,
                  entry.lowStockThreshold,
                );
                return (
                  <span
                    key={entry.label}
                    title={entry.sku}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium",
                      stockStatusTone[sizeStatus],
                    )}
                  >
                    {entry.label}
                    <span className="opacity-70">
                      {stockStatusLabel[sizeStatus]}
                    </span>
                  </span>
                );
              })}
            </div>
          )}

          {specs.length > 0 && (
            <div className="overflow-hidden rounded-xl border border-border">
              {specs.map((row, index) => (
                <div
                  key={`${row.key}-${index}`}
                  className="flex gap-3 border-b border-border/60 px-3 py-2 text-[11px] last:border-b-0"
                >
                  <span className="w-24 shrink-0 text-muted-foreground">
                    {row.key}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-foreground/90">
                    {row.value}
                  </span>
                </div>
              ))}
            </div>
          )}

          <div className="flex items-center gap-1.5 rounded-lg bg-muted/60 px-2.5 py-1.5 text-[10px] text-muted-foreground">
            <Check className="h-3 w-3 text-emerald-500" />
            {inStock ? "Ready to ship" : "Currently unavailable"}
          </div>
        </div>
      </div>

      <p className="text-center text-[10px] text-muted-foreground">
        This is how the variant looks on the marketplace.
      </p>
    </div>
  );
}
