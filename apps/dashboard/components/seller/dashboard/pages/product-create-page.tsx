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
import { useDashboard } from "@/stores/dashboard-store";
import type {
  ProductCategoryOption,
  ProductGroupDetail,
  ProductOptions,
} from "@/lib/dashboard-types";
import {
  generateSlug,
  getVariantPresets,
} from "@/temp/seller-dashboard-data";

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
};

const getErrorMessage = (error: unknown, fallback: string) => {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.message;
    if (typeof message === "string" && message) return message;
  }
  return fallback;
};

/* ─────────────────────────── page ─────────────────────────── */

export function ProductCreatePage() {
  const router = useRouter();
  const activeStore = useDashboard((state) => state.activeStore);

  const [form, setForm] = useState<FormState>(initialForm);
  const [options, setOptions] = useState<ProductOptions>({
    categories: [],
    brands: [],
    store: null,
  });
  const [optionsLoading, setOptionsLoading] = useState(true);
  const [optionsError, setOptionsError] = useState(false);
  const [optionsKey, setOptionsKey] = useState(0);
  const [saving, setSaving] = useState<"DRAFT" | "PUBLISHED" | null>(null);
  const [tagInput, setTagInput] = useState("");
  const [customType, setCustomType] = useState("");
  const [activeVariantIdx, setActiveVariantIdx] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [targetGroupId, setTargetGroupId] = useState<string | null>(null);
  const [groupTitle, setGroupTitle] = useState<string | null>(null);

  // Duplicate from the products page: /products/new?groupId=<id>
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("groupId");
    if (!id) return;

    let active = true;
    setTargetGroupId(id);

    api
      .get(`/dashboard/products/groups/${id}`)
      .then((response) => {
        if (!active) return;
        const group = response.data.data as ProductGroupDetail;
        setGroupTitle(group.title);
        setForm((current) => ({
          ...current,
          title: group.title,
          brand: group.brand,
          categoryId: group.categoryId,
          description: group.description,
          shippingWeight: String(group.shippingWeight),
          tags: group.tags ?? [],
          seoTitle: group.seoTitle,
          seoDescription: group.seoDescription,
          manufacturer: manufacturerRowsFrom(group.manufacturer),
          warranty: warrantyRowsFrom(group.warranty),
          hasVariants: true,
          variantType: group.variantType || current.variantType,
          variants: [createVariant({ variantType: group.variantType || "" })],
        }));
        setActiveVariantIdx(0);
      })
      .catch(() => {
        if (!active) return;
        toast.error("Could not load the product group.");
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    setOptionsLoading(true);
    setOptionsError(false);

    api
      .get("/dashboard/products/options")
      .then((res) => {
        if (!active) return;
        setOptions(res.data.data as ProductOptions);
        setOptionsLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setOptionsError(true);
        setOptionsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [activeStore, optionsKey]);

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

  const categoryGroups = useMemo(() => {
    const groups = new Map<string, ProductCategoryOption[]>();
    for (const category of options.categories) {
      if (category.type !== "LEAF") continue;
      const key = category.parentName ?? "Other";
      const list = groups.get(key) ?? [];
      list.push(category);
      groups.set(key, list);
    }
    return Array.from(groups.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([name, items]) => ({
        name,
        items: items.sort((a, b) => a.name.localeCompare(b.name)),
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
      variants: current.variants.map((variant) => ({ ...variant, variantType: type })),
    }));
  };

  const toggleVariants = (enabled: boolean) => {
    setErrors((current) => {
      const next = { ...current };
      delete next.variants;
      return next;
    });
    if (!enabled) {
      update({ hasVariants: false });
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
    });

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

    const toVariant = (variant: VariantState) => ({
      variantType: form.variantType.trim(),
      variantValue: variant.variantValue.trim(),
      name: `${form.title.trim()}${
        variant.variantValue.trim() ? ` - ${variant.variantValue.trim()}` : ""
      }`,
      actualPrice: Number(variant.actualPrice) || 0,
      sellingPrice: Number(variant.sellingPrice) || 0,
      returnPeriodDays: variant.returnPeriodDays,
      specifications: toSpecs(variant),
      variantStatus: variant.variantStatus,
      quantity: Number(variant.quantity) || 0,
      lowStockThreshold: Number(variant.lowStockThreshold) || 0,
      imageCount: variant.images.length,
    });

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
      seoTitle: form.seoTitle.trim(),
      seoDescription: form.seoDescription.trim(),
      manufacturer,
      warranty,
      hasVariants: form.hasVariants,
      status,
      ...(targetGroupId ? { groupId: targetGroupId } : {}),
      ...(form.hasVariants
        ? { variants: form.variants.map(toVariant) }
        : { singleVariant: toVariant(form.singleVariant) }),
    };
  };

  const handleSave = async (status: "DRAFT" | "PUBLISHED") => {
    if (saving) return;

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

      await api.post("/dashboard/products", body, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      toast.success(
        status === "PUBLISHED"
          ? "Product published successfully."
          : "Draft saved successfully.",
      );
      router.push("/products");
      router.refresh();
    } catch (error) {
      toast.error(
        getErrorMessage(error, "Could not save the product. Please try again."),
      );
      setSaving(null);
    }
  };

  const selectedVariantIndex = form.hasVariants
    ? Math.min(activeVariantIdx, Math.max(form.variants.length - 1, 0))
    : -1;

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

        <div className="flex items-center gap-2">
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
            onClick={() => setOptionsKey((key) => key + 1)}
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
                <input
                  type="text"
                  list="marketly-brand-list"
                  value={form.brand}
                  onChange={(event) => update({ brand: event.target.value })}
                  placeholder="Brand name"
                  className={cn(inputClass, errors.brand && "border-destructive")}
                />
                <datalist id="marketly-brand-list">
                  {options.brands.map((brand) => (
                    <option key={brand} value={brand} />
                  ))}
                </datalist>
              </Field>

              <Field label="Category" error={errors.categoryId} required>
                <CategorySelect
                  value={form.categoryId}
                  groups={categoryGroups}
                  loading={optionsLoading}
                  onChange={(value) => update({ categoryId: value })}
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
              <AutoTextarea
                value={form.seoTitle}
                onChange={(value) => update({ seoTitle: value.slice(0, 200) })}
                placeholder={`${options.store?.name ?? "Your store"} | Marketly, ${form.title || "Product title"}`}
                minRows={1}
              />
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
                                ? "border-accent bg-accent/15 text-accent-foreground"
                                : "border-border bg-card text-foreground hover:border-accent/50 hover:bg-muted",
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
                    {form.seoTitle ||
                      `${form.title || "Product title"} | Marketly`}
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
          </div>
        </div>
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
    (variant?.quantity ?? 0) > 0 && variant?.variantStatus !== "OUT_OF_STOCK";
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
}: {
  data: VariantState;
  title: string;
  variantType: string;
  onChange: (patch: Partial<VariantState>) => void;
  errors: Record<string, string>;
  errorPrefix: string;
  onDuplicate?: () => void;
  onRemove?: () => void;
}) {
  const priceError = errors[`${errorPrefix}price`];
  const valueError = errors[`${errorPrefix}value`];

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
            <Badge className="bg-accent/10 text-[10px] text-accent">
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
                onChange({ actualPrice: Number(event.target.value) || 0 })
              }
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
                onChange({ sellingPrice: Number(event.target.value) || 0 })
              }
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

          <Field label="Stock status">
            <div className="relative">
              <select
                value={data.variantStatus}
                onChange={(event) =>
                  onChange({
                    variantStatus: event.target.value as StockStatus,
                  })
                }
                className={cn(
                  inputClass,
                  "cursor-pointer appearance-none bg-background pr-9",
                )}
              >
                <option value="IN_STOCK">In stock</option>
                <option value="LOW_STOCK">Low stock</option>
                <option value="OUT_OF_STOCK">Out of stock</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            </div>
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Quantity">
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
          </Field>
          <Field label="Low stock alert">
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
