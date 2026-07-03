"use client";

import { useState, useEffect, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft, Upload, X, Plus, Eye, Save, Loader2,
  Tag, DollarSign, Box, Globe, Truck, Palette, Trash2, Copy,
  Image as ImageIcon,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import {
  EMPTY_SINGLE, EMPTY_FORM, MOCK_EDIT, VARIANT_TYPES, STORE_NAME,
  type VariantData, type ProductForm,
  generateSku, generateSlug, createEmptyVariant,
} from "@/temp/seller-dashboard-data";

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
  const updateSingle = (data: Partial<VariantData>) => setForm((f) => ({ ...f, single: { ...f.single, ...data } }));
  const updateVariant = (idx: number, data: Partial<VariantData>) =>
    setForm((f) => ({ ...f, variants: f.variants.map((v, i) => (i === idx ? { ...v, ...data } : v)) }));

  const addTag = () => {
    if (tagInput.trim() && !form.tags.includes(tagInput.trim())) {
      update({ tags: [...form.tags, tagInput.trim()] });
      setTagInput("");
    }
  };

  const addVariantOfType = (type: string) => {
    if (!form.variantBasis.includes(type)) update({ variantBasis: [...form.variantBasis, type] });
    const firstVariant = form.variants[0];
    const newV = createEmptyVariant(type, form.name, form.description, form.shortDescription, firstVariant?.sku?.split("-")[0]);
    if (firstVariant) {
      newV.price = firstVariant.price;
      newV.salePrice = firstVariant.salePrice;
      newV.taxClass = firstVariant.taxClass;
      newV.lowStockAlert = firstVariant.lowStockAlert;
      newV.specifications = firstVariant.specifications;
      newV.weight = firstVariant.weight;
      newV.length = firstVariant.length;
      newV.width = firstVariant.width;
      newV.height = firstVariant.height;
      newV.shippingClass = firstVariant.shippingClass;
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
    const dup: VariantData = { ...src, id: Date.now().toString(), variantValue: src.variantValue + " (copy)", sku: generateSku(src.sku.split("-")[0], src.variantType, "CPY"), images: [...src.images] };
    update({ variants: [...form.variants, dup] });
    setActiveVariantIdx(form.variants.length);
  };

  const handleSave = async () => { setSaving(true); await new Promise((r) => setTimeout(r, 1500)); setSaving(false); };

  const previewData = form.hasVariants ? form.variants[activeVariantIdx] : form.single;
  const metaTitle = form.hasVariants && previewData
    ? `${form.name}${previewData.variantType === "Color" ? ` - ${previewData.color || previewData.variantValue}` : previewData.variantValue ? ` - ${previewData.variantValue}` : ""} | ${STORE_NAME}`
    : `${form.name} | ${STORE_NAME}`;
  const metaDesc = previewData?.shortDescription || form.shortDescription || "";
  const productSlug = form.hasVariants && previewData
    ? generateSlug(form.name, previewData.variantValue)
    : generateSlug(form.name);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Link href="/seller/dashboard/products" className="flex h-8 w-8 items-center justify-center rounded-lg border border-border text-muted-foreground hover:bg-muted">
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="text-xl font-bold text-foreground">{isEditing ? "Edit Product" : "Add New Product"}</h1>
            <p className="text-xs text-muted-foreground">{isEditing ? `Editing: ${form.name}` : "Fill in all details"}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={handleSave} className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-medium text-foreground hover:bg-muted"><Save className="h-3.5 w-3.5" /> Save Draft</button>
          <button onClick={handleSave} disabled={saving} className="flex items-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-accent-foreground hover:opacity-90 disabled:opacity-60">
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
            {saving ? "Saving..." : isEditing ? "Update" : "Publish"}
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <div className="space-y-5 min-w-0">
          <Section icon={Tag} title="Product Information">
            <Field label="Product Name">
              <input type="text" value={form.name} onChange={(e) => update({ name: e.target.value })} placeholder="e.g. Wireless Headphones" className="input-field" />
            </Field>
            <Field label="Description">
              <textarea value={form.description} onChange={(e) => update({ description: e.target.value })} placeholder="Detailed product description..." rows={4} className="input-field resize-none" />
            </Field>
            <Field label="Short Description">
              <textarea value={form.shortDescription} onChange={(e) => update({ shortDescription: e.target.value })} placeholder="Brief summary (max 120)" rows={2} className="input-field resize-none" maxLength={120} />
              <p className="mt-1 text-[10px] text-muted-foreground">{form.shortDescription.length}/120</p>
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Brand"><input type="text" value={form.brand} onChange={(e) => update({ brand: e.target.value })} placeholder="Brand" className="input-field" /></Field>
              <Field label="Category">
                <select value={form.category} onChange={(e) => update({ category: e.target.value })} className="input-field">
                  <option value="">Select</option>
                  {["Electronics", "Fashion", "Beauty", "Home & Living", "Sports", "Watches", "Bags"].map((c) => <option key={c}>{c}</option>)}
                </select>
              </Field>
            </div>
            <Field label="Tags">
              <div className="flex gap-2">
                <input type="text" value={tagInput} onChange={(e) => setTagInput(e.target.value)} onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addTag())} placeholder="Press Enter to add" className="input-field flex-1" />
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
          </Section>

          <Card className="border-border shadow-sm">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-foreground">Product Variants</p>
                  <p className="text-xs text-muted-foreground mt-0.5">Multiple colors, sizes, etc.?</p>
                </div>
                <Switch checked={form.hasVariants} onCheckedChange={(v) => update({ hasVariants: v })} />
              </div>
              <AnimatePresence>
                {form.hasVariants && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                    <Separator className="my-4" />
                    <p className="text-xs font-medium text-muted-foreground mb-2">Click to add a variant:</p>
                    <div className="flex flex-wrap gap-2">
                      {VARIANT_TYPES.map((type) => (
                        <button key={type} onClick={() => addVariantOfType(type)} className="rounded-full border border-accent bg-accent/15 px-3 py-1.5 text-xs font-medium text-accent-foreground hover:bg-accent/30 transition">
                          + {type}
                        </button>
                      ))}
                      <div className="flex items-center gap-1">
                        <input type="text" value={customVariantInput} onChange={(e) => setCustomVariantInput(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addCustomVariant()} placeholder="Custom type" className="rounded-full border border-border px-3 py-1.5 text-xs outline-none w-28 text-foreground bg-background focus:border-accent" />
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
              data={form.single}
              onChange={updateSingle}
              productName={form.name}
              commonDesc={form.description}
              commonShortDesc={form.shortDescription}
              storeName={STORE_NAME}
              isColorVariant={false}
              canToggleColor
            />
          )}

          {form.hasVariants && (
            <div className="space-y-4">
              {form.variants.length === 0 ? (
                <Card className="border-border shadow-sm"><CardContent className="p-8 text-center"><p className="text-xs text-muted-foreground">Click a variant type above to add your first variant.</p></CardContent></Card>
              ) : (
                <>
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {form.variants.map((v, i) => (
                      <button key={v.id} onClick={() => setActiveVariantIdx(i)} className={`flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium whitespace-nowrap transition ${activeVariantIdx === i ? "bg-primary text-primary-foreground" : "bg-background border border-border text-foreground hover:bg-muted"}`}>
                        <span className="rounded-full bg-accent/15 px-1.5 py-0.5 text-[9px] font-bold text-accent-foreground">{v.variantType.substring(0, 3)}</span>
                        {v.variantValue || `Variant ${i + 1}`}
                      </button>
                    ))}
                  </div>

                  {form.variants[activeVariantIdx] && (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Badge className="bg-accent/15 text-accent-foreground text-[10px]">{form.variants[activeVariantIdx].variantType}</Badge>
                          <input type="text" value={form.variants[activeVariantIdx].variantValue} onChange={(e) => updateVariant(activeVariantIdx, { variantValue: e.target.value })} placeholder="Name (e.g. Space Gray, Large)" className="input-field max-w-[200px]" />
                        </div>
                        <div className="flex items-center gap-1">
                          <button onClick={() => duplicateVariant(activeVariantIdx)} className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted" title="Duplicate"><Copy className="h-3.5 w-3.5" /></button>
                          {form.variants.length > 1 && <button onClick={() => removeVariant(activeVariantIdx)} className="flex h-7 w-7 items-center justify-center rounded-lg text-destructive hover:bg-destructive/10" title="Remove"><Trash2 className="h-3.5 w-3.5" /></button>}
                        </div>
                      </div>
                      <VariantEditor
                        data={form.variants[activeVariantIdx]}
                        onChange={(d) => updateVariant(activeVariantIdx, d)}
                        productName={form.name}
                        commonDesc={form.description}
                        commonShortDesc={form.shortDescription}
                        storeName={STORE_NAME}
                        isColorVariant={form.variants[activeVariantIdx].variantType === "Color"}
                        canToggleColor={form.variants[activeVariantIdx].variantType !== "Color"}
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
              <CardHeader className="pb-2"><CardTitle className="text-xs font-semibold text-foreground flex items-center gap-1.5"><Eye className="h-3 w-3 text-accent" /> Preview</CardTitle></CardHeader>
              <CardContent>
                <div className="rounded-xl border border-border overflow-hidden">
                  <div className="aspect-[4/3] bg-muted flex items-center justify-center">
                    {previewData?.images?.length ? (
                      <img src={previewData.images[0]} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <ImageIcon className="h-8 w-8 text-muted" />
                    )}
                  </div>
                  <div className="p-3 space-y-1.5">
                    <p className="text-[10px] text-muted-foreground">{form.brand || "Brand"}</p>
                    <p className="text-xs font-medium text-foreground line-clamp-2">{form.name || "Product Name"}</p>
                    {previewData?.variantValue && <Badge variant="secondary" className="text-[9px] bg-muted">{previewData.variantValue}</Badge>}
                    <div className="flex items-baseline gap-2 pt-1">
                      <span className="text-sm font-bold text-foreground">₹{((previewData?.salePrice ?? previewData?.price) || 0).toLocaleString()}</span>
                      {previewData?.salePrice && previewData.price > 0 && <span className="text-[10px] text-muted-foreground line-through">₹{previewData.price.toLocaleString()}</span>}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-border shadow-sm">
              <CardHeader className="pb-2"><CardTitle className="text-xs font-semibold text-foreground">SEO Preview</CardTitle></CardHeader>
              <CardContent>
                <div className="rounded-xl border border-border p-3 space-y-1">
                  <p className="text-xs font-medium text-foreground truncate">{metaTitle || "Product | Store"}</p>
                  <p className="text-[10px] text-accent truncate">marketly.com/products/{productSlug || "..."}</p>
                  <p className="text-[10px] text-muted-foreground line-clamp-2">{metaDesc || "No description"}</p>
                </div>
              </CardContent>
            </Card>

            <Card className="border-border shadow-sm">
              <CardContent className="p-4 space-y-2 text-[10px]">
                <div className="flex justify-between"><span className="text-muted-foreground">Status</span><Badge className={`text-[9px] ${form.status === "Published" ? "bg-accent/15 text-accent-foreground" : "bg-muted text-foreground"}`}>{form.status}</Badge></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Variants</span><span className="font-medium text-foreground">{form.hasVariants ? form.variants.length : "None"}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Images</span><span className="font-medium text-foreground">{previewData?.images?.length || 0}/5</span></div>
                {previewData?.sku && <div className="flex justify-between"><span className="text-muted-foreground">SKU</span><span className="font-medium text-foreground font-mono">{previewData.sku}</span></div>}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}

function VariantEditor({ data, onChange, productName, commonDesc, commonShortDesc, storeName, isColorVariant, canToggleColor }: {
  data: VariantData;
  onChange: (d: Partial<VariantData>) => void;
  productName: string;
  commonDesc: string;
  commonShortDesc: string;
  storeName: string;
  isColorVariant: boolean;
  canToggleColor: boolean;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const margin = data.salePrice ? data.price - data.salePrice : 0;
  const discountPct = data.price > 0 && data.salePrice ? ((margin / data.price) * 100).toFixed(0) : "0";

  useEffect(() => {
    if (!data.description && commonDesc) onChange({ description: commonDesc });
    if (!data.shortDescription && commonShortDesc) onChange({ shortDescription: commonShortDesc });
  }, [commonDesc, commonShortDesc]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    const remaining = 5 - data.images.length;
    const toProcess = Array.from(files).slice(0, remaining);
    toProcess.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (reader.result) {
          onChange({ images: [...data.images, reader.result as string] });
        }
      };
      reader.readAsDataURL(file);
    });
    e.target.value = "";
  };

  const removeImage = (idx: number) => onChange({ images: data.images.filter((_, i) => i !== idx) });
  const setCover = (idx: number) => {
    const arr = [...data.images];
    const [item] = arr.splice(idx, 1);
    arr.unshift(item);
    onChange({ images: arr });
  };

  const metaTitle = data.variantValue
    ? `${productName}${isColorVariant ? ` - ${data.color || data.variantValue}` : ` - ${data.variantValue}`} | ${storeName}`
    : `${productName} | ${storeName}`;

  return (
    <div className="space-y-5">
      <Section icon={Tag} title="Variant Description">
        <Field label="Description">
          <textarea value={data.description} onChange={(e) => onChange({ description: e.target.value })} rows={3} className="input-field resize-none" />
        </Field>
        <Field label="Short Description">
          <textarea value={data.shortDescription} onChange={(e) => onChange({ shortDescription: e.target.value })} rows={2} className="input-field resize-none" maxLength={120} />
        </Field>
      </Section>

      <Section icon={ImageIcon} title="Images (max 5)">
        <p className="text-xs text-muted-foreground -mt-1">First image = cover. Click &quot;Set cover&quot; to change.</p>
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
          {data.images.map((img, i) => (
            <div key={i} className="relative aspect-square rounded-xl border-2 border-border bg-muted overflow-hidden group">
              <img src={img} alt="" className="h-full w-full object-cover" />
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition flex items-center justify-center opacity-0 group-hover:opacity-100">
                <button onClick={() => removeImage(i)} className="flex h-6 w-6 items-center justify-center rounded-full bg-destructive text-destructive-foreground"><X className="h-3 w-3" /></button>
              </div>
              {i === 0 && <Badge className="absolute bottom-1 left-1 text-[7px] bg-foreground text-background px-1 py-0">Cover</Badge>}
              {i > 0 && <button onClick={() => setCover(i)} className="absolute bottom-1 right-1 text-[7px] bg-background/90 text-foreground px-1.5 py-0.5 rounded font-medium opacity-0 group-hover:opacity-100">Set cover</button>}
            </div>
          ))}
          {data.images.length < 5 && (
            <label onClick={() => fileInputRef.current?.click()} className="aspect-square rounded-xl border-2 border-dashed border-border bg-background flex flex-col items-center justify-center gap-1 cursor-pointer hover:border-accent hover:bg-muted transition">
              <Upload className="h-4 w-4 text-muted-foreground" />
              <span className="text-[9px] text-muted-foreground">Upload</span>
            </label>
          )}
        </div>
        <input ref={fileInputRef} type="file" accept="image/*" multiple onChange={handleFileUpload} className="hidden" />
      </Section>

      <Card className="border-border shadow-sm">
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2"><Palette className="h-4 w-4 text-accent" /><span className="text-sm font-semibold text-foreground">Color</span></div>
            {canToggleColor && <Switch checked={data.colorEnabled} onCheckedChange={(v) => onChange({ colorEnabled: v })} />}
          </div>
          {data.colorEnabled && (
            <div className="mt-3">
              <input type="text" value={data.color} onChange={(e) => onChange({ color: e.target.value })} placeholder="e.g. Space Gray, Midnight Blue" className="input-field" />
            </div>
          )}
        </CardContent>
      </Card>

      <Section icon={DollarSign} title="Pricing">
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Price (₹)"><input type="number" value={data.price || ""} onChange={(e) => onChange({ price: Number(e.target.value) })} placeholder="4999" className="input-field" /></Field>
          <Field label="Sale Price (₹)"><input type="number" value={data.salePrice ?? ""} onChange={(e) => onChange({ salePrice: e.target.value ? Number(e.target.value) : null })} placeholder="3999" className="input-field" /></Field>
          <Field label="Tax Class"><select value={data.taxClass} onChange={(e) => onChange({ taxClass: e.target.value })} className="input-field"><option>Standard (18% GST)</option><option>Reduced (12% GST)</option><option>Zero-rated</option></select></Field>
        </div>
        {data.price > 0 && data.salePrice && (
          <div className="rounded-xl bg-accent/15 p-3 flex items-center gap-4 text-center">
            <div><p className="text-[10px] text-muted-foreground">Discount</p><p className="text-sm font-bold text-accent">{discountPct}%</p></div>
            <Separator orientation="vertical" className="h-8" />
            <div><p className="text-[10px] text-muted-foreground">Savings</p><p className="text-sm font-bold text-foreground">₹{margin.toLocaleString()}</p></div>
          </div>
        )}
      </Section>

      <Section icon={Tag} title="Specifications">
        <textarea value={data.specifications} onChange={(e) => onChange({ specifications: e.target.value })} placeholder="Key: Value (one per line)" rows={4} className="input-field resize-none font-mono text-xs" />
      </Section>

      <Section icon={Box} title="Inventory">
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="SKU"><input type="text" value={data.sku} onChange={(e) => onChange({ sku: e.target.value })} placeholder="PROD-001" className="input-field font-mono" /></Field>
          <Field label="Stock"><input type="number" value={data.stock || ""} onChange={(e) => onChange({ stock: Number(e.target.value) })} placeholder="24" className="input-field" /></Field>
          <Field label="Low Stock Alert"><input type="number" value={data.lowStockAlert || ""} onChange={(e) => onChange({ lowStockAlert: Number(e.target.value) })} placeholder="5" className="input-field" /></Field>
        </div>
        <Field label="Barcode"><input type="text" value={data.barcode} onChange={(e) => onChange({ barcode: e.target.value })} placeholder="EAN/UPC" className="input-field font-mono" /></Field>
      </Section>

      <Section icon={Globe} title="SEO (Auto-generated)">
        <Field label="Meta Title">
          <div className="input-field bg-muted cursor-not-allowed text-xs text-foreground">{metaTitle}</div>
        </Field>
        <Field label="Meta Description">
          <div className="input-field bg-muted cursor-not-allowed text-xs text-foreground min-h-[40px]">{data.shortDescription || "—"}</div>
        </Field>
        <Field label="URL Slug">
          <div className="flex items-center rounded-xl border border-border overflow-hidden bg-muted">
            <span className="px-3 py-2.5 text-xs text-muted-foreground whitespace-nowrap">/products/</span>
            <span className="flex-1 px-3 py-2.5 text-xs text-foreground">{data.variantValue ? generateSlug(productName, data.variantValue) : generateSlug(productName) || "..."}</span>
          </div>
        </Field>
      </Section>

      <Section icon={Truck} title="Shipping">
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Weight (kg)"><input type="text" value={data.weight} onChange={(e) => onChange({ weight: e.target.value })} placeholder="0.3" className="input-field" /></Field>
          <Field label="Length (cm)"><input type="text" value={data.length} onChange={(e) => onChange({ length: e.target.value })} placeholder="20" className="input-field" /></Field>
          <Field label="Width (cm)"><input type="text" value={data.width} onChange={(e) => onChange({ width: e.target.value })} placeholder="15" className="input-field" /></Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Height (cm)"><input type="text" value={data.height} onChange={(e) => onChange({ height: e.target.value })} placeholder="8" className="input-field" /></Field>
          <Field label="Shipping Class"><select value={data.shippingClass} onChange={(e) => onChange({ shippingClass: e.target.value })} className="input-field"><option>Standard</option><option>Express</option><option>Free Shipping</option><option>Heavy/Bulky</option></select></Field>
        </div>
      </Section>
    </div>
  );
}

function Section({ icon: Icon, title, children }: { icon: typeof Tag; title: string; children: React.ReactNode }) {
  return (
    <Card className="border-border shadow-sm">
      <CardHeader className="pb-3"><div className="flex items-center gap-2"><Icon className="h-4 w-4 text-accent" /><CardTitle className="text-sm font-semibold text-foreground">{title}</CardTitle></div></CardHeader>
      <CardContent className="space-y-4">{children}</CardContent>
    </Card>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><label className="text-[10px] font-medium text-muted-foreground uppercase tracking-wide">{label}</label><div className="mt-1">{children}</div></div>;
}
