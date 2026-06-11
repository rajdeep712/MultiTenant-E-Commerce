import { useState, useEffect, useRef } from "react";
import { Link, useParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft, Upload, X, GripVertical, Plus, Eye, Save, Loader2,
  Tag, DollarSign, Box, Globe, Truck, Palette, Trash2, Copy,
  Image as ImageIcon,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";

// ─── Types ───

interface VariantData {
  id: string;
  variantType: string;
  variantValue: string;
  images: string[]; // base64 data URLs
  color: string; // color name e.g. "Space Gray"
  colorEnabled: boolean;
  description: string;
  shortDescription: string;
  price: number;
  salePrice: number | null;
  taxClass: string;
  sku: string;
  stock: number;
  lowStockAlert: number;
  barcode: string;
  specifications: string;
  weight: string;
  length: string;
  width: string;
  height: string;
  shippingClass: string;
}

interface ProductForm {
  name: string;
  description: string;
  shortDescription: string;
  brand: string;
  category: string;
  tags: string[];
  status: string;
  storeName: string;
  hasVariants: boolean;
  single: VariantData;
  variants: VariantData[];
  variantBasis: string[];
}

const VARIANT_TYPES = ["Color", "Size", "Storage", "Version"];
const STORE_NAME = "My Store";

function generateSku(baseSku: string, type: string, value: string): string {
  const prefix = baseSku || "PROD";
  const suffix = value ? value.replace(/\s+/g, "").substring(0, 3).toUpperCase() : type.substring(0, 3).toUpperCase();
  const rand = Math.floor(Math.random() * 900 + 100);
  return `${prefix}-${suffix}-${rand}`;
}

function generateSlug(name: string, variantValue?: string): string {
  const base = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  if (variantValue) {
    const vSlug = variantValue.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    return `${base}-${vSlug}`;
  }
  return base;
}

function createEmptyVariant(type: string, productName: string, desc: string, shortDesc: string, baseSku?: string): VariantData {
  return {
    id: Date.now().toString() + Math.random().toString(36).substring(2, 5),
    variantType: type,
    variantValue: "",
    images: [],
    color: "",
    colorEnabled: type === "Color",
    description: desc,
    shortDescription: shortDesc,
    price: 0,
    salePrice: null,
    taxClass: "Standard (18% GST)",
    sku: baseSku ? generateSku(baseSku, type, "") : "",
    stock: 0,
    lowStockAlert: 5,
    barcode: "",
    specifications: "",
    weight: "",
    length: "",
    width: "",
    height: "",
    shippingClass: "Standard",
  };
}

const EMPTY_SINGLE: VariantData = {
  id: "single", variantType: "", variantValue: "", images: [], color: "",
  colorEnabled: true, description: "", shortDescription: "",
  price: 0, salePrice: null, taxClass: "Standard (18% GST)", sku: "", stock: 0,
  lowStockAlert: 5, barcode: "", specifications: "", weight: "", length: "",
  width: "", height: "", shippingClass: "Standard",
};

const EMPTY_FORM: ProductForm = {
  name: "", description: "", shortDescription: "", brand: "", category: "",
  tags: [], status: "Draft", storeName: STORE_NAME, hasVariants: false,
  single: { ...EMPTY_SINGLE }, variants: [], variantBasis: [],
};

// Mock for edit
const MOCK_EDIT: Record<string, ProductForm> = {
  "1": {
    name: "Wireless Noise-Cancelling Headphones",
    description: "Experience premium audio with hybrid ANC, 40-hour battery, and memory foam cushions.",
    shortDescription: "Premium wireless headphones with ANC and 40hr battery",
    brand: "AudioLab", category: "Electronics", tags: ["wireless", "audio"],
    status: "Published", storeName: STORE_NAME, hasVariants: true, single: { ...EMPTY_SINGLE },
    variantBasis: ["Color"],
    variants: [
      { id: "v1", variantType: "Color", variantValue: "Space Gray", images: [], color: "Space Gray", colorEnabled: true, description: "Experience premium audio with hybrid ANC, 40-hour battery, and memory foam cushions.", shortDescription: "Premium wireless headphones with ANC and 40hr battery", price: 4999, salePrice: 3999, taxClass: "Standard (18% GST)", sku: "WHP-001-GRY", stock: 12, lowStockAlert: 5, barcode: "", specifications: "Driver: 40mm\nBattery: 40 hours\nBluetooth: 5.3", weight: "0.28", length: "20", width: "18", height: "8", shippingClass: "Standard" },
      { id: "v2", variantType: "Color", variantValue: "Midnight Black", images: [], color: "Midnight Black", colorEnabled: true, description: "Experience premium audio with hybrid ANC, 40-hour battery, and memory foam cushions.", shortDescription: "Premium wireless headphones with ANC and 40hr battery", price: 4999, salePrice: 3999, taxClass: "Standard (18% GST)", sku: "WHP-001-BLK", stock: 8, lowStockAlert: 5, barcode: "", specifications: "Driver: 40mm\nBattery: 40 hours\nBluetooth: 5.3", weight: "0.28", length: "20", width: "18", height: "8", shippingClass: "Standard" },
    ],
  },
};

// ─── Main Component ───

export default function ProductCreatePage() {
  const { id } = useParams<{ id: string }>();
  const isEditing = Boolean(id);
  const [form, setForm] = useState<ProductForm>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [tagInput, setTagInput] = useState("");
  const [activeVariantIdx, setActiveVariantIdx] = useState(0);
  const [customVariantInput, setCustomVariantInput] = useState("");

  useEffect(() => {
    if (id && MOCK_EDIT[id]) setForm(MOCK_EDIT[id]);
    else if (!id) setForm(EMPTY_FORM);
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

  // Variant management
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

  // Get the active variant data for preview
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
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Link to="/seller/products" className="flex h-8 w-8 items-center justify-center rounded-lg border border-border text-[#6d9d87] hover:bg-[#f0f7f0]">
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="text-xl font-bold text-[#043b3b]">{isEditing ? "Edit Product" : "Add New Product"}</h1>
            <p className="text-xs text-[#6d9d87]">{isEditing ? `Editing: ${form.name}` : "Fill in all details"}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={handleSave} className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-medium text-[#224c44] hover:bg-[#f0f7f0]"><Save className="h-3.5 w-3.5" /> Save Draft</button>
          <button onClick={handleSave} disabled={saving} className="flex items-center gap-1.5 rounded-lg bg-[#2dc088] px-4 py-2 text-xs font-semibold text-[#043b3b] hover:bg-[#24a375] disabled:opacity-60">
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
            {saving ? "Saving..." : isEditing ? "Update" : "Publish"}
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        {/* ═══ LEFT — Form ═══ */}
        <div className="space-y-5 min-w-0">
          {/* Product Information */}
          <Section icon={Tag} title="Product Information">
            <Field label="Product Name">
              <input type="text" value={form.name} onChange={(e) => update({ name: e.target.value })} placeholder="e.g. Wireless Headphones" className="input-field" />
            </Field>
            <Field label="Description">
              <textarea value={form.description} onChange={(e) => update({ description: e.target.value })} placeholder="Detailed product description..." rows={4} className="input-field resize-none" />
            </Field>
            <Field label="Short Description">
              <textarea value={form.shortDescription} onChange={(e) => update({ shortDescription: e.target.value })} placeholder="Brief summary (max 120)" rows={2} className="input-field resize-none" maxLength={120} />
              <p className="mt-1 text-[10px] text-[#6d9d87]">{form.shortDescription.length}/120</p>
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
                <button onClick={addTag} className="rounded-lg border border-border px-3 text-xs font-medium text-[#224c44] hover:bg-[#f0f7f0]">Add</button>
              </div>
              {form.tags.length > 0 && (
                <div className="flex gap-1.5 mt-2 flex-wrap">
                  {form.tags.map((t) => (
                    <Badge key={t} variant="secondary" className="text-[10px] bg-[#f0f7f0] text-[#224c44] gap-1 pr-1">
                      {t} <button onClick={() => update({ tags: form.tags.filter((x) => x !== t) })}><X className="h-2.5 w-2.5" /></button>
                    </Badge>
                  ))}
                </div>
              )}
            </Field>
          </Section>

          {/* Variants Toggle */}
          <Card className="border-border shadow-sm">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-[#043b3b]">Product Variants</p>
                  <p className="text-xs text-[#6d9d87] mt-0.5">Multiple colors, sizes, etc.?</p>
                </div>
                <Switch checked={form.hasVariants} onCheckedChange={(v) => update({ hasVariants: v })} />
              </div>
              <AnimatePresence>
                {form.hasVariants && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                    <Separator className="my-4" />
                    <p className="text-xs font-medium text-[#6d9d87] mb-2">Click to add a variant:</p>
                    <div className="flex flex-wrap gap-2">
                      {VARIANT_TYPES.map((type) => (
                        <button key={type} onClick={() => addVariantOfType(type)} className="rounded-full border border-[#2dc088] bg-[#ccfbc3]/20 px-3 py-1.5 text-xs font-medium text-[#043b3b] hover:bg-[#ccfbc3]/50 transition">
                          + {type}
                        </button>
                      ))}
                      <div className="flex items-center gap-1">
                        <input type="text" value={customVariantInput} onChange={(e) => setCustomVariantInput(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addCustomVariant()} placeholder="Custom type" className="rounded-full border border-border px-3 py-1.5 text-xs outline-none w-28 focus:border-[#2dc088]" />
                        <button onClick={addCustomVariant} className="rounded-full bg-[#043b3b] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#224c44]">Create</button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </CardContent>
          </Card>

          {/* ─── NO VARIANTS ─── */}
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

          {/* ─── WITH VARIANTS ─── */}
          {form.hasVariants && (
            <div className="space-y-4">
              {form.variants.length === 0 ? (
                <Card className="border-border shadow-sm"><CardContent className="p-8 text-center"><p className="text-xs text-[#6d9d87]">Click a variant type above to add your first variant.</p></CardContent></Card>
              ) : (
                <>
                  {/* Variant tabs */}
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {form.variants.map((v, i) => (
                      <button key={v.id} onClick={() => setActiveVariantIdx(i)} className={`flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium whitespace-nowrap transition ${activeVariantIdx === i ? "bg-[#043b3b] text-white" : "bg-white border border-border text-[#224c44] hover:bg-[#f0f7f0]"}`}>
                        <span className="rounded-full bg-[#ccfbc3] px-1.5 py-0.5 text-[9px] font-bold text-[#043b3b]">{v.variantType.substring(0, 3)}</span>
                        {v.variantValue || `Variant ${i + 1}`}
                      </button>
                    ))}
                  </div>

                  {/* Active variant editor */}
                  {form.variants[activeVariantIdx] && (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Badge className="bg-[#ccfbc3] text-[#043b3b] text-[10px]">{form.variants[activeVariantIdx].variantType}</Badge>
                          <input type="text" value={form.variants[activeVariantIdx].variantValue} onChange={(e) => updateVariant(activeVariantIdx, { variantValue: e.target.value })} placeholder="Name (e.g. Space Gray, Large)" className="input-field max-w-[200px]" />
                        </div>
                        <div className="flex items-center gap-1">
                          <button onClick={() => duplicateVariant(activeVariantIdx)} className="flex h-7 w-7 items-center justify-center rounded-lg text-[#6d9d87] hover:bg-[#f0f7f0]" title="Duplicate"><Copy className="h-3.5 w-3.5" /></button>
                          {form.variants.length > 1 && <button onClick={() => removeVariant(activeVariantIdx)} className="flex h-7 w-7 items-center justify-center rounded-lg text-red-400 hover:bg-red-50" title="Remove"><Trash2 className="h-3.5 w-3.5" /></button>}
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

        {/* ═══ RIGHT — Sticky Preview ═══ */}
        <div className="hidden lg:block">
          <div className="sticky top-20 space-y-4">
            {/* Product Card Preview */}
            <Card className="border-border shadow-sm">
              <CardHeader className="pb-2"><CardTitle className="text-xs font-semibold text-[#043b3b] flex items-center gap-1.5"><Eye className="h-3 w-3 text-[#2dc088]" /> Preview</CardTitle></CardHeader>
              <CardContent>
                <div className="rounded-xl border border-border overflow-hidden">
                  <div className="aspect-[4/3] bg-[#f0f7f0] flex items-center justify-center">
                    {previewData?.images?.length ? (
                      <img src={previewData.images[0]} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <ImageIcon className="h-8 w-8 text-[#e0ebe4]" />
                    )}
                  </div>
                  <div className="p-3 space-y-1.5">
                    <p className="text-[10px] text-[#6d9d87]">{form.brand || "Brand"}</p>
                    <p className="text-xs font-medium text-[#043b3b] line-clamp-2">{form.name || "Product Name"}</p>
                    {previewData?.variantValue && <Badge variant="secondary" className="text-[9px] bg-[#f0f7f0]">{previewData.variantValue}</Badge>}
                    <div className="flex items-baseline gap-2 pt-1">
                      <span className="text-sm font-bold text-[#043b3b]">₹{((previewData?.salePrice ?? previewData?.price) || 0).toLocaleString()}</span>
                      {previewData?.salePrice && previewData.price > 0 && <span className="text-[10px] text-[#6d9d87] line-through">₹{previewData.price.toLocaleString()}</span>}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* SEO Preview */}
            <Card className="border-border shadow-sm">
              <CardHeader className="pb-2"><CardTitle className="text-xs font-semibold text-[#043b3b]">SEO Preview</CardTitle></CardHeader>
              <CardContent>
                <div className="rounded-xl border border-border p-3 space-y-1">
                  <p className="text-xs font-medium text-blue-700 truncate">{metaTitle || "Product | Store"}</p>
                  <p className="text-[10px] text-green-700 truncate">marketly.com/products/{productSlug || "..."}</p>
                  <p className="text-[10px] text-[#6d9d87] line-clamp-2">{metaDesc || "No description"}</p>
                </div>
              </CardContent>
            </Card>

            {/* Quick Info */}
            <Card className="border-border shadow-sm">
              <CardContent className="p-4 space-y-2 text-[10px]">
                <div className="flex justify-between"><span className="text-[#6d9d87]">Status</span><Badge className={`text-[9px] ${form.status === "Published" ? "bg-[#ccfbc3] text-[#043b3b]" : "bg-amber-50 text-amber-700"}`}>{form.status}</Badge></div>
                <div className="flex justify-between"><span className="text-[#6d9d87]">Variants</span><span className="font-medium text-[#224c44]">{form.hasVariants ? form.variants.length : "None"}</span></div>
                <div className="flex justify-between"><span className="text-[#6d9d87]">Images</span><span className="font-medium text-[#224c44]">{previewData?.images?.length || 0}/5</span></div>
                {previewData?.sku && <div className="flex justify-between"><span className="text-[#6d9d87]">SKU</span><span className="font-medium text-[#224c44] font-mono">{previewData.sku}</span></div>}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Variant Editor ───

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

  // Sync description from common if empty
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

  // Auto meta
  const metaTitle = data.variantValue
    ? `${productName}${isColorVariant ? ` - ${data.color || data.variantValue}` : ` - ${data.variantValue}`} | ${storeName}`
    : `${productName} | ${storeName}`;

  return (
    <div className="space-y-5">
      {/* Description (editable, prefilled) */}
      <Section icon={Tag} title="Variant Description">
        <Field label="Description">
          <textarea value={data.description} onChange={(e) => onChange({ description: e.target.value })} rows={3} className="input-field resize-none" />
        </Field>
        <Field label="Short Description">
          <textarea value={data.shortDescription} onChange={(e) => onChange({ shortDescription: e.target.value })} rows={2} className="input-field resize-none" maxLength={120} />
        </Field>
      </Section>

      {/* Images */}
      <Section icon={ImageIcon} title="Images (max 5)">
        <p className="text-xs text-[#6d9d87] -mt-1">First image = cover. Click "Set cover" to change.</p>
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
          {data.images.map((img, i) => (
            <div key={i} className="relative aspect-square rounded-xl border-2 border-[#e0ebe4] bg-[#f0f7f0] overflow-hidden group">
              <img src={img} alt="" className="h-full w-full object-cover" />
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition flex items-center justify-center opacity-0 group-hover:opacity-100">
                <button onClick={() => removeImage(i)} className="flex h-6 w-6 items-center justify-center rounded-full bg-red-500 text-white"><X className="h-3 w-3" /></button>
              </div>
              {i === 0 && <Badge className="absolute bottom-1 left-1 text-[7px] bg-[#043b3b] text-white px-1 py-0">Cover</Badge>}
              {i > 0 && <button onClick={() => setCover(i)} className="absolute bottom-1 right-1 text-[7px] bg-white/90 text-[#043b3b] px-1.5 py-0.5 rounded font-medium opacity-0 group-hover:opacity-100">Set cover</button>}
            </div>
          ))}
          {data.images.length < 5 && (
            <label onClick={() => fileInputRef.current?.click()} className="aspect-square rounded-xl border-2 border-dashed border-[#e0ebe4] bg-white flex flex-col items-center justify-center gap-1 cursor-pointer hover:border-[#2dc088] hover:bg-[#f0f7f0] transition">
              <Upload className="h-4 w-4 text-[#6d9d87]" />
              <span className="text-[9px] text-[#6d9d87]">Upload</span>
            </label>
          )}
        </div>
        <input ref={fileInputRef} type="file" accept="image/*" multiple onChange={handleFileUpload} className="hidden" />
      </Section>

      {/* Color */}
      <Card className="border-border shadow-sm">
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2"><Palette className="h-4 w-4 text-[#2dc088]" /><span className="text-sm font-semibold text-[#043b3b]">Color</span></div>
            {canToggleColor && <Switch checked={data.colorEnabled} onCheckedChange={(v) => onChange({ colorEnabled: v })} />}
          </div>
          {data.colorEnabled && (
            <div className="mt-3">
              <input type="text" value={data.color} onChange={(e) => onChange({ color: e.target.value })} placeholder="e.g. Space Gray, Midnight Blue" className="input-field" />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Pricing */}
      <Section icon={DollarSign} title="Pricing">
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Price (₹)"><input type="number" value={data.price || ""} onChange={(e) => onChange({ price: Number(e.target.value) })} placeholder="4999" className="input-field" /></Field>
          <Field label="Sale Price (₹)"><input type="number" value={data.salePrice ?? ""} onChange={(e) => onChange({ salePrice: e.target.value ? Number(e.target.value) : null })} placeholder="3999" className="input-field" /></Field>
          <Field label="Tax Class"><select value={data.taxClass} onChange={(e) => onChange({ taxClass: e.target.value })} className="input-field"><option>Standard (18% GST)</option><option>Reduced (12% GST)</option><option>Zero-rated</option></select></Field>
        </div>
        {data.price > 0 && data.salePrice && (
          <div className="rounded-xl bg-[#ccfbc3]/20 p-3 flex items-center gap-4 text-center">
            <div><p className="text-[10px] text-[#6d9d87]">Discount</p><p className="text-sm font-bold text-[#2dc088]">{discountPct}%</p></div>
            <Separator orientation="vertical" className="h-8" />
            <div><p className="text-[10px] text-[#6d9d87]">Savings</p><p className="text-sm font-bold text-[#043b3b]">₹{margin.toLocaleString()}</p></div>
          </div>
        )}
      </Section>

      {/* Specifications */}
      <Section icon={Tag} title="Specifications">
        <textarea value={data.specifications} onChange={(e) => onChange({ specifications: e.target.value })} placeholder="Key: Value (one per line)" rows={4} className="input-field resize-none font-mono text-xs" />
      </Section>

      {/* Inventory */}
      <Section icon={Box} title="Inventory">
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="SKU"><input type="text" value={data.sku} onChange={(e) => onChange({ sku: e.target.value })} placeholder="PROD-001" className="input-field font-mono" /></Field>
          <Field label="Stock"><input type="number" value={data.stock || ""} onChange={(e) => onChange({ stock: Number(e.target.value) })} placeholder="24" className="input-field" /></Field>
          <Field label="Low Stock Alert"><input type="number" value={data.lowStockAlert || ""} onChange={(e) => onChange({ lowStockAlert: Number(e.target.value) })} placeholder="5" className="input-field" /></Field>
        </div>
        <Field label="Barcode"><input type="text" value={data.barcode} onChange={(e) => onChange({ barcode: e.target.value })} placeholder="EAN/UPC" className="input-field font-mono" /></Field>
      </Section>

      {/* SEO (non-editable, auto-generated) */}
      <Section icon={Globe} title="SEO (Auto-generated)">
        <Field label="Meta Title">
          <div className="input-field bg-[#f0f7f0] cursor-not-allowed text-xs text-[#224c44]">{metaTitle}</div>
        </Field>
        <Field label="Meta Description">
          <div className="input-field bg-[#f0f7f0] cursor-not-allowed text-xs text-[#224c44] min-h-[40px]">{data.shortDescription || "—"}</div>
        </Field>
        <Field label="URL Slug">
          <div className="flex items-center rounded-xl border border-[#e0ebe4] overflow-hidden bg-[#f0f7f0]">
            <span className="px-3 py-2.5 text-xs text-[#6d9d87] whitespace-nowrap">/products/</span>
            <span className="flex-1 px-3 py-2.5 text-xs text-[#224c44]">{data.variantValue ? generateSlug(productName, data.variantValue) : generateSlug(productName) || "..."}</span>
          </div>
        </Field>
      </Section>

      {/* Shipping */}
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

// ─── Shared UI ───

function Section({ icon: Icon, title, children }: { icon: typeof Tag; title: string; children: React.ReactNode }) {
  return (
    <Card className="border-border shadow-sm">
      <CardHeader className="pb-3"><div className="flex items-center gap-2"><Icon className="h-4 w-4 text-[#2dc088]" /><CardTitle className="text-sm font-semibold text-[#043b3b]">{title}</CardTitle></div></CardHeader>
      <CardContent className="space-y-4">{children}</CardContent>
    </Card>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><label className="text-[10px] font-medium text-[#6d9d87] uppercase tracking-wide">{label}</label><div className="mt-1">{children}</div></div>;
}
