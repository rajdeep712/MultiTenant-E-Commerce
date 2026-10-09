"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft, Upload, X, Plus, Eye, Save, Loader2,
  Tag, DollarSign, Box, Globe, Truck, Trash2, Copy,
  Image as ImageIcon, GripVertical, ChevronDown, Search,
} from "lucide-react";
import { DragDropContext, Droppable, Draggable, type DropResult } from "@hello-pangea/dnd";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import {
  EMPTY_SINGLE_VARIANT, EMPTY_FORM, MOCK_EDIT, CATEGORY_TREE, FLAT_CATEGORIES,
  type VariantData, type ProductForm, type ImageData, type SpecPair,
  generateSku, generateSlug, createEmptyVariant, getVariantPresets,
} from "@/temp/seller-dashboard-data";

function normalizeCover(images: ImageData[]): ImageData[] {
  return images.map((img, i) => ({ ...img, isCover: i === 0 }));
}

function findGroupName(categoryId: string): string | undefined {
  return FLAT_CATEGORIES.find((c) => c.id === categoryId)?.groupName;
}

export function ProductCreatePage() {
  const params = useParams();
  const id = params?.id as string | undefined;
  const isEditing = Boolean(id);
  const [form, setForm] = useState<ProductForm>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [tagInput, setTagInput] = useState("");
  const [activeVariantIdx, setActiveVariantIdx] = useState(0);
  const [customVariantInput, setCustomVariantInput] = useState("");

  useEffect(() => {
    if (id && MOCK_EDIT[id]) {
      setForm(JSON.parse(JSON.stringify(MOCK_EDIT[id])));
    } else if (!id) {
      setForm(JSON.parse(JSON.stringify(EMPTY_FORM)));
    }
  }, [id]);

  const update = (data: Partial<ProductForm>) => setForm((f) => ({ ...f, ...data }));
  const updateSingle = (data: Partial<VariantData>) => setForm((f) => ({ ...f, singleVariant: { ...f.singleVariant, ...data } }));
  const updateVariant = (idx: number, data: Partial<VariantData>) =>
    setForm((f) => ({ ...f, variants: f.variants.map((v, i) => (i === idx ? { ...v, ...data } : v)) }));

  const selectedGroupName = useMemo(() => findGroupName(form.categoryId), [form.categoryId]);
  const variantPresets = useMemo(() => getVariantPresets(selectedGroupName), [selectedGroupName]);

  const computedSlug = useMemo(() => generateSlug(form.title), [form.title]);
  const defaultSeoTitle = useMemo(
    () => `${form.storeName} | Marketly, ${form.title}`,
    [form.storeName, form.title],
  );
  const defaultSeoDescription = useMemo(
    () => (form.description ? form.description.slice(0, 160) : ""),
    [form.description],
  );

  const addTag = () => {
    if (tagInput.trim() && !form.tags.includes(tagInput.trim())) {
      update({ tags: [...form.tags, tagInput.trim()] });
      setTagInput("");
    }
  };

  const addVariantOfType = (type: string) => {
    const firstVariant = form.variants[0];
    const baseSku = firstVariant?.sku?.split("-")[0] || "PROD";
    const newV = createEmptyVariant(type);
    newV.sku = generateSku(baseSku, type, "");
    if (firstVariant) {
      newV.actualPrice = firstVariant.actualPrice;
      newV.sellingPrice = firstVariant.sellingPrice;
      newV.variantStatus = firstVariant.variantStatus;
      newV.specifications = firstVariant.specifications;
      newV.quantity = firstVariant.quantity;
      newV.lowStockThreshold = firstVariant.lowStockThreshold;
    }
    update({ variants: [...form.variants, newV] });
    setActiveVariantIdx(form.variants.length);
  };

  const addCustomVariant = () => {
    if (customVariantInput.trim()) {
      addVariantOfType(customVariantInput.trim());
      setCustomVariantInput("");
    }
  };

  const removeVariant = (idx: number) => {
    const nv = form.variants.filter((_, i) => i !== idx);
    update({ variants: nv });
    if (activeVariantIdx >= nv.length) setActiveVariantIdx(Math.max(0, nv.length - 1));
  };

  const duplicateVariant = (idx: number) => {
    const src = form.variants[idx];
    const dup: VariantData = {
      ...src,
      id: Date.now().toString() + Math.random().toString(36).substring(2, 7),
      variantValue: src.variantValue + " (copy)",
      sku: generateSku(src.sku.split("-")[0] || "PROD", "CPY", ""),
      images: src.images.map((img) => ({ ...img })),
    };
    update({ variants: [...form.variants, dup] });
    setActiveVariantIdx(form.variants.length);
  };

  const handleSave = async (status?: "DRAFT" | "PUBLISHED") => {
    setSaving(true);
    if (status) update({ status });
    await new Promise((r) => setTimeout(r, 1500));
    setSaving(false);
  };

  const previewData = form.hasVariants ? form.variants[activeVariantIdx] : form.singleVariant;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Link href="/products" className="flex h-8 w-8 items-center justify-center rounded-lg border border-border text-muted-foreground hover:bg-muted">
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="text-xl font-bold text-foreground">{isEditing ? "Edit Product" : "Add New Product"}</h1>
            <p className="text-xs text-muted-foreground">{isEditing ? `Editing: ${form.title}` : "Fill in all details"}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => handleSave("DRAFT")} className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-medium text-foreground hover:bg-muted">
            <Save className="h-3.5 w-3.5" /> Save Draft
          </button>
          <button onClick={() => handleSave("PUBLISHED")} disabled={saving} className="flex items-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-accent-foreground hover:opacity-90 disabled:opacity-60">
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
            {saving ? "Saving..." : isEditing ? "Update" : "Publish"}
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <div className="space-y-5 min-w-0">
          <Section icon={Tag} title="Product Information" className="!overflow-visible">
            <Field label="Product Title">
              <input
                type="text"
                value={form.title}
                onChange={(e) => update({ title: e.target.value })}
                placeholder="e.g. Wireless Noise-Cancelling Headphones"
                className="input-field"
              />
            </Field>
            <Field label="Description">
              <textarea
                value={form.description}
                onChange={(e) => update({ description: e.target.value })}
                placeholder="Detailed product description..."
                rows={4}
                className="input-field resize-none"
              />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Brand">
                <input
                  type="text"
                  value={form.brand}
                  onChange={(e) => update({ brand: e.target.value })}
                  placeholder="Brand name"
                  className="input-field"
                />
              </Field>
              <Field label="Category">
                <CategoryTreeSelect
                  value={form.categoryId}
                  onChange={(id) => update({ categoryId: id })}
                />
              </Field>
            </div>
            <Field label="Tags">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addTag())}
                  placeholder="Press Enter to add"
                  className="input-field flex-1"
                />
                <button onClick={addTag} className="rounded-lg border border-border px-3 text-xs font-medium text-foreground hover:bg-muted">Add</button>
              </div>
              {form.tags.length > 0 && (
                <div className="flex gap-1.5 mt-2 flex-wrap">
                  {form.tags.map((t) => (
                    <Badge key={t} variant="secondary" className="text-[10px] bg-muted text-foreground gap-1 pr-1">
                      {t} <button onClick={() => update({ tags: form.tags.filter((x) => x !== t) })}><X className="h-2.5 w-2.5" /></button>
                    </Badge>
                  ))}
                </div>
              )}
            </Field>
            <Field label="Shipping Weight (kg)">
              <input
                type="number"
                step="0.01"
                value={form.shippingWeight || ""}
                onChange={(e) => update({ shippingWeight: Number(e.target.value) })}
                placeholder="0.5"
                className="input-field"
              />
            </Field>
          </Section>

          <Section icon={Globe} title="Search Engine Visibility">
            <Field label="Meta Title">
              <input
                type="text"
                value={form.seoTitle}
                onChange={(e) => update({ seoTitle: e.target.value })}
                placeholder={defaultSeoTitle}
                className="input-field"
              />
              {!form.seoTitle && defaultSeoTitle && (
                <p className="mt-1 text-[10px] text-muted-foreground">Auto: {defaultSeoTitle}</p>
              )}
            </Field>
            <Field label="Meta Description">
              <textarea
                value={form.seoDescription}
                onChange={(e) => update({ seoDescription: e.target.value })}
                placeholder={defaultSeoDescription || "Auto-generated from description..."}
                rows={2}
                className="input-field resize-none"
                maxLength={160}
              />
              <p className="mt-1 text-[10px] text-muted-foreground">
                {(form.seoDescription || defaultSeoDescription).length}/160
              </p>
            </Field>
            <Field label="URL Slug">
              <div className="flex items-center rounded-xl border border-border overflow-hidden bg-muted">
                <span className="px-3 py-2.5 text-xs text-muted-foreground whitespace-nowrap">/products/</span>
                <span className="flex-1 px-3 py-2.5 text-xs text-foreground">{computedSlug || "..."}</span>
              </div>
            </Field>
          </Section>

          <Card className="border-border shadow-sm">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-foreground">Product Variants</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {form.hasVariants
                      ? `${form.variants.length} variant${form.variants.length !== 1 ? "s" : ""} configured`
                      : "Single product — no variants"}
                  </p>
                </div>
                <Switch checked={form.hasVariants} onCheckedChange={(v) => update({ hasVariants: v })} />
              </div>
              <AnimatePresence>
                {form.hasVariants && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden"
                  >
                    <Separator className="my-4" />
                    <p className="text-xs font-medium text-muted-foreground mb-2">
                      {selectedGroupName
                        ? `Presets for ${selectedGroupName}:`
                        : "Select a category first or type a custom variant type:"}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {variantPresets.map((type) => (
                        <button
                          key={type}
                          onClick={() => addVariantOfType(type)}
                          className="rounded-full border border-accent bg-accent/15 px-3 py-1.5 text-xs font-medium text-accent-foreground hover:bg-accent/30 transition"
                        >
                          + {type}
                        </button>
                      ))}
                      <div className="flex items-center gap-1">
                        <input
                          type="text"
                          value={customVariantInput}
                          onChange={(e) => setCustomVariantInput(e.target.value)}
                          onKeyDown={(e) => e.key === "Enter" && addCustomVariant()}
                          placeholder="Custom type"
                          className="rounded-full border border-border px-3 py-1.5 text-xs outline-none w-28 text-foreground bg-background focus:border-accent"
                        />
                        <button onClick={addCustomVariant} className="rounded-full bg-foreground px-3 py-1.5 text-xs font-medium text-background hover:opacity-90">Create</button>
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
              onChange={updateSingle}
              productTitle={form.title}
            />
          )}

          {form.hasVariants && (
            <div className="space-y-4">
              {form.variants.length === 0 ? (
                <Card className="border-border shadow-sm">
                  <CardContent className="p-8 text-center">
                    <p className="text-xs text-muted-foreground">Click a variant type above to add your first variant.</p>
                  </CardContent>
                </Card>
              ) : (
                <>
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {form.variants.map((v, i) => (
                      <button
                        key={v.id}
                        onClick={() => setActiveVariantIdx(i)}
                        className={`flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium whitespace-nowrap transition ${
                          activeVariantIdx === i
                            ? "bg-primary text-primary-foreground"
                            : "bg-background border border-border text-foreground hover:bg-muted"
                        }`}
                      >
                        <span className="rounded-full bg-accent/15 px-1.5 py-0.5 text-[9px] font-bold text-accent-foreground">
                          {v.variantValue ? v.variantValue.substring(0, 3).toUpperCase() : "VAR"}
                        </span>
                        {v.variantValue || `Variant ${i + 1}`}
                      </button>
                    ))}
                  </div>

                  {form.variants[activeVariantIdx] && (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Badge className="bg-accent/15 text-accent-foreground text-[10px]">
                            Variant {activeVariantIdx + 1}
                          </Badge>
                          <span className="text-xs text-muted-foreground">{form.variants[activeVariantIdx].sku}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <button onClick={() => duplicateVariant(activeVariantIdx)} className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted" title="Duplicate">
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                          {form.variants.length > 1 && (
                            <button onClick={() => removeVariant(activeVariantIdx)} className="flex h-7 w-7 items-center justify-center rounded-lg text-destructive hover:bg-destructive/10" title="Remove">
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                      <VariantEditor
                        data={form.variants[activeVariantIdx]}
                        onChange={(d) => updateVariant(activeVariantIdx, d)}
                        productTitle={form.title}
                      />
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>

        <div className="hidden lg:block">
          <div className="sticky top-20 space-y-4">
            <Card className="border-border shadow-sm">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                  <Eye className="h-3 w-3 text-accent" /> Preview
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="rounded-xl border border-border overflow-hidden">
                  <div className="aspect-[4/3] bg-muted flex items-center justify-center">
                    {previewData?.images?.length ? (
                      <img
                        src={previewData.images.find((img) => img.isCover)?.preview || previewData.images[0].preview}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <ImageIcon className="h-8 w-8 text-muted" />
                    )}
                  </div>
                  <div className="p-3 space-y-1.5">
                    <p className="text-[10px] text-muted-foreground">{form.brand || "Brand"}</p>
                    <p className="text-xs font-medium text-foreground line-clamp-2">{form.title || "Product Name"}</p>
                    {previewData?.variantValue && (
                      <Badge variant="secondary" className="text-[9px] bg-muted">{previewData.variantValue}</Badge>
                    )}
                    <div className="flex items-baseline gap-2 pt-1">
                      <span className="text-sm font-bold text-foreground">
                        ₹{(previewData?.sellingPrice || previewData?.actualPrice || 0).toLocaleString()}
                      </span>
                      {previewData?.sellingPrice && previewData.actualPrice > 0 && (
                        <span className="text-[10px] text-muted-foreground line-through">
                          ₹{previewData.actualPrice.toLocaleString()}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-border shadow-sm">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-semibold text-foreground">SEO Preview</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="rounded-xl border border-border p-3 space-y-1">
                  <p className="text-xs font-medium text-foreground truncate">
                    {form.seoTitle || defaultSeoTitle || "Product | Store"}
                  </p>
                  <p className="text-[10px] text-accent truncate">
                    marketly.com/products/{computedSlug || "..."}
                  </p>
                  <p className="text-[10px] text-muted-foreground line-clamp-2">
                    {form.seoDescription || defaultSeoDescription || "No description"}
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card className="border-border shadow-sm">
              <CardContent className="p-4 space-y-2 text-[10px]">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Status</span>
                  <Badge className={`text-[9px] ${form.status === "PUBLISHED" ? "bg-accent/15 text-accent-foreground" : "bg-muted text-foreground"}`}>
                    {form.status === "PUBLISHED" ? "Published" : "Draft"}
                  </Badge>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Variants</span>
                  <span className="font-medium text-foreground">{form.hasVariants ? form.variants.length : "None"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Images</span>
                  <span className="font-medium text-foreground">{previewData?.images?.length || 0}/5</span>
                </div>
                {previewData?.sku && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">SKU</span>
                    <span className="font-medium text-foreground font-mono">{previewData.sku}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Store</span>
                  <span className="font-medium text-foreground">{form.storeName}</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}

function VariantEditor({ data, onChange, productTitle }: {
  data: VariantData;
  onChange: (d: Partial<VariantData>) => void;
  productTitle: string;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageDragEnd = (result: DropResult) => {
    if (!result.destination) return;
    const items = Array.from(data.images);
    const [moved] = items.splice(result.source.index, 1);
    items.splice(result.destination.index, 0, moved);
    onChange({ images: normalizeCover(items) });
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    const remaining = 5 - data.images.length;
    const toProcess = Array.from(files).slice(0, remaining);
    const newImages: ImageData[] = [];
    for (const file of toProcess) {
      const dataUrl = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.readAsDataURL(file);
      });
      newImages.push({ preview: dataUrl, isCover: false });
    }
    onChange({ images: normalizeCover([...data.images, ...newImages]) });
    e.target.value = "";
  };

  const removeImage = (idx: number) =>
    onChange({ images: normalizeCover(data.images.filter((_, i) => i !== idx)) });

  const setCover = (idx: number) => {
    const items = Array.from(data.images);
    const [item] = items.splice(idx, 1);
    items.unshift(item);
    onChange({ images: normalizeCover(items) });
  };

  return (
    <div className="space-y-5">
      <Section icon={Tag} title="Variant Details">
        <Field label="Variant Value">
          <input
            type="text"
            value={data.variantValue}
            onChange={(e) => {
              onChange({
                variantValue: e.target.value,
                name: productTitle && e.target.value ? `${productTitle} - ${e.target.value}` : e.target.value,
              });
            }}
            placeholder="e.g. Space Gray, Large, 128GB"
            className="input-field"
          />
        </Field>
      </Section>

      <Section icon={DollarSign} title="Pricing">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Actual Price (₹)">
            <input
              type="number"
              value={data.actualPrice || ""}
              onChange={(e) => onChange({ actualPrice: Number(e.target.value) })}
              placeholder="4999"
              className="input-field"
            />
          </Field>
          <Field label="Selling Price (₹)">
            <input
              type="number"
              value={data.sellingPrice ?? ""}
              onChange={(e) => onChange({ sellingPrice: e.target.value ? Number(e.target.value) : 0 })}
              placeholder="3999"
              className="input-field"
            />
          </Field>
        </div>
        {data.actualPrice > 0 && data.sellingPrice > 0 && data.sellingPrice < data.actualPrice && (
          <div className="rounded-xl bg-accent/15 p-3 flex items-center gap-4">
            <div>
              <p className="text-[10px] text-muted-foreground">Discount</p>
              <p className="text-sm font-bold text-accent">
                {Math.round((1 - data.sellingPrice / data.actualPrice) * 100)}%
              </p>
            </div>
            <Separator orientation="vertical" className="h-8" />
            <div>
              <p className="text-[10px] text-muted-foreground">Savings</p>
              <p className="text-sm font-bold text-foreground">
                ₹{(data.actualPrice - data.sellingPrice).toLocaleString()}
              </p>
            </div>
          </div>
        )}
      </Section>

      <Section icon={Box} title="Inventory">
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="SKU">
            <input
              type="text"
              value={data.sku}
              onChange={(e) => onChange({ sku: e.target.value })}
              placeholder="AUTO-GENERATED"
              className="input-field font-mono"
            />
          </Field>
          <Field label="Quantity">
            <input
              type="number"
              value={data.quantity || ""}
              onChange={(e) => onChange({ quantity: Number(e.target.value) })}
              placeholder="0"
              className="input-field"
            />
          </Field>
          <Field label="Low Stock Alert">
            <input
              type="number"
              value={data.lowStockThreshold || ""}
              onChange={(e) => onChange({ lowStockThreshold: Number(e.target.value) })}
              placeholder="5"
              className="input-field"
            />
          </Field>
        </div>
        <Field label="Stock Status">
          <select
            value={data.variantStatus}
            onChange={(e) => onChange({ variantStatus: e.target.value as VariantData["variantStatus"] })}
            className="input-field"
          >
            <option value="IN_STOCK">In Stock</option>
            <option value="LOW_STOCK">Low Stock</option>
            <option value="OUT_OF_STOCK">Out of Stock</option>
          </select>
        </Field>
      </Section>

      <Section icon={Tag} title="Specifications">
        <SpecEditor
          value={data.specifications}
          onChange={(v) => onChange({ specifications: v })}
        />
      </Section>

      <Section icon={ImageIcon} title="Images (max 5)">
        <p className="text-xs text-muted-foreground -mt-1">
          Drag to reorder. First image = Cover.
        </p>
        <DragDropContext onDragEnd={handleImageDragEnd}>
          <Droppable droppableId="images" direction="horizontal">
            {(provided) => (
              <div
                ref={provided.innerRef}
                {...provided.droppableProps}
                className="flex gap-3 overflow-x-auto pb-2"
              >
                {data.images.map((img, i) => (
                  <Draggable key={`img-${i}`} draggableId={`img-${i}`} index={i}>
                    {(provided, snapshot) => (
                      <div
                        ref={provided.innerRef}
                        {...provided.draggableProps}
                        className={`relative flex-shrink-0 w-24 h-24 rounded-xl border-2 overflow-hidden group ${
                          snapshot.isDragging
                            ? "border-accent shadow-lg z-10"
                            : "border-border bg-muted"
                        }`}
                      >
                        <div
                          {...provided.dragHandleProps}
                          className="absolute top-1 left-1 z-10 flex h-5 w-5 items-center justify-center rounded bg-black/50 text-white opacity-0 group-hover:opacity-100 cursor-grab transition-opacity"
                        >
                          <GripVertical className="h-3 w-3" />
                        </div>
                        <img src={img.preview} alt="" className="h-full w-full object-cover" />
                        <button
                          onClick={(e) => { e.stopPropagation(); removeImage(i); }}
                          className="absolute top-1 right-1 z-10 flex h-5 w-5 items-center justify-center rounded-full bg-destructive text-destructive-foreground opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <X className="h-2.5 w-2.5" />
                        </button>
                        {i === 0 && (
                          <Badge className="absolute bottom-1 left-1 text-[7px] bg-foreground text-background px-1 py-0">
                            Cover
                          </Badge>
                        )}
                        {i > 0 && (
                          <button
                            onClick={() => setCover(i)}
                            className="absolute bottom-1 right-1 text-[7px] bg-background/90 text-foreground px-1.5 py-0.5 rounded font-medium opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            Set cover
                          </button>
                        )}
                      </div>
                    )}
                  </Draggable>
                ))}
                {provided.placeholder}
                {data.images.length < 5 && (
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    className="flex-shrink-0 w-24 h-24 rounded-xl border-2 border-dashed border-border bg-background flex flex-col items-center justify-center gap-1 cursor-pointer hover:border-accent hover:bg-muted transition"
                  >
                    <Upload className="h-4 w-4 text-muted-foreground" />
                    <span className="text-[8px] text-muted-foreground">Upload</span>
                  </div>
                )}
              </div>
            )}
          </Droppable>
        </DragDropContext>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          onChange={handleFileUpload}
          className="hidden"
        />
      </Section>
    </div>
  );
}

function CategoryTreeSelect({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const selected = FLAT_CATEGORIES.find((c) => c.id === value);

  const filtered = useMemo(() => {
    if (!search.trim()) return null;
    const q = search.toLowerCase();
    return FLAT_CATEGORIES.filter(
      (c) => c.name.toLowerCase().includes(q) || c.groupName.toLowerCase().includes(q),
    );
  }, [search]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="input-field w-full text-left flex items-center justify-between"
      >
        <span className={selected ? "text-foreground" : "text-muted-foreground"}>
          {selected ? `${selected.groupName} › ${selected.name}` : "Select a category"}
        </span>
        <ChevronDown className={`h-3.5 w-3.5 text-muted-foreground transition ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="absolute z-50 mt-1 w-full rounded-xl border border-border bg-popover shadow-xl shadow-black/5 dark:shadow-black/20 max-h-72 flex flex-col">
          <div className="flex items-center gap-2 px-3 py-2 border-b border-border bg-muted/30">
            <Search className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search categories..."
              className="w-full bg-transparent text-xs text-foreground outline-none placeholder:text-muted-foreground"
              autoFocus
            />
            {search && (
              <button onClick={() => setSearch("")} className="text-muted-foreground hover:text-foreground">
                <X className="h-3 w-3" />
              </button>
            )}
          </div>
          <div className="overflow-y-auto flex-1">
            {filtered ? (
              filtered.length === 0 ? (
                <p className="px-4 py-6 text-xs text-muted-foreground text-center">No categories found</p>
              ) : (
                filtered.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => { onChange(cat.id); setOpen(false); setSearch(""); }}
                    className={`w-full px-4 py-2 text-left text-xs transition flex items-center gap-2 ${
                      value === cat.id
                        ? "bg-accent/10 text-accent-foreground font-medium"
                        : "text-foreground hover:bg-muted"
                    }`}
                  >
                    <span className="text-muted-foreground">{cat.groupName} ›</span>
                    {cat.name}
                  </button>
                ))
              )
            ) : (
              CATEGORY_TREE.map((group) => (
                <div key={group.id}>
                  <div className="px-4 py-1.5 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider bg-muted/30">
                    {group.name}
                  </div>
                  {group.children.map((leaf) => (
                    <button
                      key={leaf.id}
                      type="button"
                      onClick={() => { onChange(leaf.id); setOpen(false); }}
                      className={`w-full px-4 py-2 text-left text-xs transition ${
                        value === leaf.id
                          ? "bg-accent/10 text-accent-foreground font-medium"
                          : "text-foreground hover:bg-muted"
                      }`}
                    >
                      {leaf.name}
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

function SpecEditor({ value, onChange }: { value: SpecPair[]; onChange: (v: SpecPair[]) => void }) {
  const [newKey, setNewKey] = useState("");
  const [newVal, setNewVal] = useState("");

  const add = () => {
    if (newKey.trim() && newVal.trim()) {
      onChange([...value, { key: newKey.trim(), value: newVal.trim() }]);
      setNewKey("");
      setNewVal("");
    }
  };

  return (
    <div className="space-y-2">
      {value.length === 0 && (
        <p className="text-xs text-muted-foreground">No specifications yet. Add one below.</p>
      )}
      {value.map((pair, i) => (
        <div key={i} className="flex items-center gap-2">
          <input
            type="text"
            value={pair.key}
            onChange={(e) => {
              const next = [...value];
              next[i] = { ...next[i], key: e.target.value };
              onChange(next);
            }}
            placeholder="Key"
            className="input-field flex-1 font-mono text-xs"
          />
          <span className="text-muted-foreground text-xs">:</span>
          <input
            type="text"
            value={pair.value}
            onChange={(e) => {
              const next = [...value];
              next[i] = { ...next[i], value: e.target.value };
              onChange(next);
            }}
            placeholder="Value"
            className="input-field flex-1 font-mono text-xs"
          />
          <button
            onClick={() => onChange(value.filter((_, j) => j !== i))}
            className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted shrink-0"
          >
            <Trash2 className="h-3 w-3" />
          </button>
        </div>
      ))}
      <div className="flex items-center gap-2 pt-1">
        <input
          type="text"
          value={newKey}
          onChange={(e) => setNewKey(e.target.value)}
          placeholder="Key"
          className="input-field flex-1 font-mono text-xs"
        />
        <span className="text-muted-foreground text-xs">:</span>
        <input
          type="text"
          value={newVal}
          onChange={(e) => setNewVal(e.target.value)}
          placeholder="Value"
          className="input-field flex-1 font-mono text-xs"
          onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), add())}
        />
        <button
          onClick={add}
          disabled={!newKey.trim() || !newVal.trim()}
          className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent/15 text-accent-foreground hover:bg-accent/30 disabled:opacity-40 shrink-0"
        >
          <Plus className="h-3 w-3" />
        </button>
      </div>
    </div>
  );
}

function Section({ icon: Icon, title, children, className }: { icon: typeof Tag; title: string; children: React.ReactNode; className?: string }) {
  return (
    <Card className={`border-border shadow-sm ${className || ""}`}>
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <Icon className="h-4 w-4 text-accent" />
          <CardTitle className="text-sm font-semibold text-foreground">{title}</CardTitle>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">{children}</CardContent>
    </Card>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wide">{label}</label>
      <div className="mt-1">{children}</div>
    </div>
  );
}
