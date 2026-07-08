"use client";

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Store,
  Upload,
  Sparkles,
  Check,
  Search,
  X,
  ImageIcon,
  Wand2,
  LoaderIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface StoreCategory {
  slug: string;
  name: string;
  icon: string;
}

interface StoresAddModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function Spinner({ className }: { className?: string }) {
  return <LoaderIcon className={cn("size-4 animate-spin", className)} />;
}

export function StoresAddModal({ open, onOpenChange }: StoresAddModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [categories, setCategories] = useState<StoreCategory[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState("");

  const [storeName, setStoreName] = useState("");
  const [storeDescription, setStoreDescription] = useState("");

  const [logoMode, setLogoMode] = useState<"upload" | "ai">("upload");
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);

  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [modalGenerating, setModalGenerating] = useState(false);
  const [modalAiLogos, setModalAiLogos] = useState<string[]>([]);
  const [modalSelectedLogo, setModalSelectedLogo] = useState<string | null>(null);
  const [modalSearchQuery, setModalSearchQuery] = useState("");
  const [aiLogos, setAiLogos] = useState<string[]>([]);
  const [selectedAiLogo, setSelectedAiLogo] = useState<string | null>(null);

  const [useDifferentAddress, setUseDifferentAddress] = useState(false);
  const [address, setAddress] = useState({ street: "", city: "", state: "", zip: "", country: "" });

  const [useDifferentBank, setUseDifferentBank] = useState(false);
  const [bank, setBank] = useState({ accountNumber: "", ifsc: "", bankName: "" });

  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;

    (async () => {
      try {
        setLoadingCategories(true);
        const res = await api.get("/seller/categories");
        if (res.data.success) {
          setCategories(res.data.data || []);
        }
      } catch {
        toast.error("Failed to load categories");
      } finally {
        setLoadingCategories(false);
      }
    })();
  }, [open]);

  useEffect(() => {
    if (!open) {
      setStoreName("");
      setStoreDescription("");
      setLogoMode("upload");
      setLogoFile(null);
      setLogoPreview(null);
      setAiLogos([]);
      setSelectedAiLogo(null);
      setSelectedCategories([]);
      setSearchQuery("");
      setModalAiLogos([]);
      setModalSelectedLogo(null);
      setModalGenerating(false);
      setModalSearchQuery("");
      setUseDifferentAddress(false);
      setAddress({ street: "", city: "", state: "", zip: "", country: "" });
      setUseDifferentBank(false);
      setBank({ accountNumber: "", ifsc: "", bankName: "" });
      setSubmitting(false);
    }
  }, [open]);

  const filteredCategories = categories.filter(
    (c) =>
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.slug.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  const toggleCategory = (slug: string) => {
    setSelectedCategories((prev) =>
      prev.includes(slug)
        ? prev.filter((s) => s !== slug)
        : prev.length < 5
          ? [...prev, slug]
          : prev,
    );
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1 * 1024 * 1024) {
      toast.error("Logo must be under 1 MB");
      return;
    }
    setLogoFile(file);
    setLogoPreview(URL.createObjectURL(file));
  };

  const handleGenerateInModal = () => {
    setModalGenerating(true);
    setTimeout(() => {
      setModalAiLogos([
        "https://placehold.co/400x100/6366f1/ffffff?text=Logo+1",
        "https://placehold.co/400x100/8b5cf6/ffffff?text=Logo+2",
        "https://placehold.co/400x100/ec4899/ffffff?text=Logo+3",
      ]);
      setModalGenerating(false);
    }, 2000);
  };

  const confirmAiLogo = () => {
    if (modalSelectedLogo) {
      setSelectedAiLogo(modalSelectedLogo);
      setAiLogos(modalAiLogos);
      setLogoMode("ai");
      setAiModalOpen(false);
    }
  };

  const closeAiModal = () => {
    setAiModalOpen(false);
    setModalAiLogos([]);
    setModalSelectedLogo(null);
    setModalGenerating(false);
  };

  const handleSubmit = async () => {
    if (!storeName.trim()) {
      toast.error("Store name is required");
      return;
    }
    if (selectedCategories.length === 0) {
      toast.error("Please select at least one category");
      return;
    }

    setSubmitting(true);
    await new Promise((r) => setTimeout(r, 1500));
    toast.success("Store created successfully!");
    setSubmitting(false);
    onOpenChange(false);
  };

  const isReady = storeName.trim() && selectedCategories.length > 0;

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent
          className="sm:max-w-[720px] w-full sm:h-[660px] max-h-[85vh] overflow-hidden !grid-rows-[auto_1fr_auto]"
          data-lenis-prevent
        >
          <DialogHeader>
            <DialogTitle>Create a New Store</DialogTitle>
            <DialogDescription>
              Fill in the details below to create your store.
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-[1fr_220px] gap-5 overflow-hidden min-h-0">
            <div className="slim-scroll overflow-y-auto overflow-x-hidden min-w-0 space-y-4 pr-1">
              <div className="space-y-1.5">
                <Label>Store Name</Label>
                <Input
                  placeholder="e.g. Jane's Fashion Store"
                  value={storeName}
                  onChange={(e) => setStoreName(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label>Store Description</Label>
                <Textarea
                  placeholder="Brief description of your store..."
                  value={storeDescription}
                  onChange={(e) => setStoreDescription(e.target.value)}
                  rows={3}
                />
              </div>

              <Separator />

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium">Business Address</p>
                    <p className="text-[11px] text-muted-foreground">Use a different address for this store</p>
                  </div>
                  <Switch
                    checked={useDifferentAddress}
                    onCheckedChange={setUseDifferentAddress}
                  />
                </div>

                {useDifferentAddress && (
                  <div className="grid grid-cols-2 gap-3">
                    <div className="col-span-2 space-y-1.5">
                      <Label>Street Address</Label>
                      <Input
                        placeholder="123 Main St"
                        value={address.street}
                        onChange={(e) => setAddress((p) => ({ ...p, street: e.target.value }))}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>City</Label>
                      <Input
                        placeholder="New York"
                        value={address.city}
                        onChange={(e) => setAddress((p) => ({ ...p, city: e.target.value }))}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>State</Label>
                      <Input
                        placeholder="NY"
                        value={address.state}
                        onChange={(e) => setAddress((p) => ({ ...p, state: e.target.value }))}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>ZIP Code</Label>
                      <Input
                        placeholder="10001"
                        value={address.zip}
                        onChange={(e) => setAddress((p) => ({ ...p, zip: e.target.value }))}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Country</Label>
                      <Input
                        placeholder="United States"
                        value={address.country}
                        onChange={(e) => setAddress((p) => ({ ...p, country: e.target.value }))}
                      />
                    </div>
                  </div>
                )}
              </div>

              <Separator />

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium">Bank Details</p>
                    <p className="text-[11px] text-muted-foreground">Use different bank details for payouts</p>
                  </div>
                  <Switch
                    checked={useDifferentBank}
                    onCheckedChange={setUseDifferentBank}
                  />
                </div>

                {useDifferentBank && (
                  <div className="space-y-3">
                    <div className="space-y-1.5">
                      <Label>Account Number</Label>
                      <Input
                        placeholder="Enter account number"
                        value={bank.accountNumber}
                        onChange={(e) => setBank((p) => ({ ...p, accountNumber: e.target.value }))}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>IFSC Code</Label>
                      <Input
                        placeholder="e.g. HDFC0001234"
                        value={bank.ifsc}
                        onChange={(e) => setBank((p) => ({ ...p, ifsc: e.target.value }))}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Bank Name</Label>
                      <Input
                        placeholder="e.g. HDFC Bank"
                        value={bank.bankName}
                        onChange={(e) => setBank((p) => ({ ...p, bankName: e.target.value }))}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-4 min-h-0">
              <div className="shrink-0 space-y-3">
                <div>
                  <p className="text-sm font-medium">Store Logo</p>
                  <p className="text-[11px] text-muted-foreground">Upload or generate with AI</p>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setLogoMode("upload")}
                    className={`flex-1 flex items-center justify-center gap-2 text-sm h-8 rounded-lg border transition-colors cursor-pointer ${
                      logoMode === "upload"
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-background text-muted-foreground border-border hover:bg-accent"
                    }`}
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Upload
                  </button>
                  <button
                    type="button"
                    onClick={() => setLogoMode("ai")}
                    className={`flex-1 flex items-center justify-center gap-2 text-sm h-8 rounded-lg border transition-colors cursor-pointer ${
                      logoMode === "ai"
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-background text-muted-foreground border-border hover:bg-accent"
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    AI
                  </button>
                </div>

                {logoMode === "upload" ? (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full aspect-[3/1] rounded-xl border-2 border-dashed border-border hover:border-primary/50 transition-colors flex flex-col items-center justify-center gap-1.5 bg-muted/30 hover:bg-muted/50 cursor-pointer"
                  >
                    {logoPreview ? (
                      <img src={logoPreview} alt="Logo preview" className="h-12 object-contain" />
                    ) : (
                      <>
                        <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center">
                          <ImageIcon className="w-3.5 h-3.5 text-muted-foreground" />
                        </div>
                        <div className="text-center">
                          <p className="text-[11px] font-medium">Click to upload</p>
                          <p className="text-[9px] text-muted-foreground mt-0.5">PNG, JPEG, WEBP · 1 MB max</p>
                        </div>
                      </>
                    )}
                  </button>
                ) : (
                  <div className="space-y-2">
                    {aiLogos.length > 0 ? (
                      <>
                        <p className="text-[11px] text-muted-foreground">Click to change</p>
                        <div className="grid grid-cols-1 gap-1.5">
                          {aiLogos.map((img, i) => (
                            <button
                              key={i}
                              type="button"
                              onClick={() => setSelectedAiLogo(img)}
                              className={`w-full aspect-[4/1] rounded-lg border-2 overflow-hidden transition-all bg-white cursor-pointer ${
                                selectedAiLogo === img
                                  ? "border-primary ring-2 ring-primary/20"
                                  : "border-border hover:border-muted-foreground/30"
                              }`}
                            >
                              <img src={img} alt={`Logo option ${i + 1}`} className="w-full h-full object-contain p-1" />
                            </button>
                          ))}
                        </div>
                      </>
                    ) : (
                      <Button type="button" variant="outline" className="w-full h-9 text-xs cursor-pointer" onClick={() => setAiModalOpen(true)}>
                        <Sparkles className="w-3.5 h-3.5" />
                        Generate with AI
                      </Button>
                    )}
                  </div>
                )}

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={handleFileSelect}
                />

                {logoFile && (
                  <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                    <Check className="w-3 h-3 text-emerald-500 shrink-0" />
                    <span className="truncate">{logoFile.name}</span>
                    <button
                      type="button"
                      onClick={() => { setLogoFile(null); setLogoPreview(null); }}
                      className="ml-auto text-muted-foreground hover:text-foreground cursor-pointer shrink-0"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                )}
              </div>

              <div className="flex flex-col min-h-0 flex-1 gap-2">
                <div className="shrink-0">
                  <p className="text-sm font-medium">Categories</p>
                  <p className="text-[11px] text-muted-foreground">Select up to 5</p>
                </div>

                <div className="relative shrink-0">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground pointer-events-none" />
                  <input
                    type="text"
                    placeholder="Search..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full h-8 pl-8 pr-3 rounded-lg border border-border bg-background text-xs outline-none focus:border-primary transition-colors"
                  />
                </div>

                <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground shrink-0">
                  <span>{selectedCategories.length}/{5}</span>
                  <div className="flex gap-[3px]">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <div
                        key={i}
                        className={`w-3 h-1.5 rounded-full transition-colors ${
                          i < selectedCategories.length ? "bg-primary" : "bg-muted"
                        }`}
                      />
                    ))}
                  </div>
                </div>

                {loadingCategories ? (
                  <div className="flex flex-wrap gap-1.5 shrink-0">
                    {[1, 2, 3, 4].map((i) => (
                      <Skeleton key={i} className="h-6 w-16 rounded-full" />
                    ))}
                  </div>
                ) : (
                  <div className="slim-scroll flex-1 overflow-y-auto min-h-0" data-lenis-prevent>
                    <div className="flex flex-wrap gap-1.5 content-start">
                      {filteredCategories.length === 0 ? (
                        <p className="text-xs text-muted-foreground py-3 w-full text-center">No categories found</p>
                      ) : (
                        filteredCategories.map((cat) => {
                          const selected = selectedCategories.includes(cat.slug);
                          return (
                            <button
                              key={cat.slug}
                              type="button"
                              onClick={() => toggleCategory(cat.slug)}
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium border transition-all cursor-pointer ${
                                selected
                                  ? "bg-primary text-primary-foreground border-primary"
                                  : "bg-background text-muted-foreground border-border hover:border-muted-foreground/30 hover:text-foreground"
                              }`}
                            >
                              {selected && <Check className="w-2.5 h-2.5" />}
                              {cat.name}
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          <DialogFooter showCloseButton>
            <Button
              onClick={handleSubmit}
              disabled={!isReady || submitting}
              className="cursor-pointer"
            >
              {submitting ? (
                <>
                  <Spinner />
                  Creating...
                </>
              ) : (
                <>
                  <Store className="w-4 h-4" />
                  Create Store
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AnimatePresence>
        {aiModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm"
            onClick={(e) => { if (e.target === e.currentTarget) closeAiModal(); }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="bg-background rounded-2xl border border-border shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 space-y-5"
              data-lenis-prevent
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Wand2 className="w-5 h-5 text-primary" />
                  <h2 className="text-lg font-semibold text-foreground">Generate Logo with AI</h2>
                </div>
                <button
                  type="button"
                  onClick={closeAiModal}
                  className="p-1.5 rounded-lg hover:bg-accent text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {!modalGenerating && modalAiLogos.length === 0 && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-foreground mb-1">Select your store categories</p>
                      <p className="text-xs text-muted-foreground">Categories help us generate a more relevant logo.</p>
                    </div>
                    <span className="text-xs text-muted-foreground whitespace-nowrap">
                      {selectedCategories.length} / <span className={selectedCategories.length >= 5 ? "text-destructive font-medium" : ""}>5</span>
                    </span>
                  </div>

                  <div className="flex gap-1.5">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <div
                        key={i}
                        className={`h-1.5 flex-1 rounded-full transition-colors ${i < selectedCategories.length ? "bg-primary" : "bg-muted"}`}
                      />
                    ))}
                  </div>

                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <input
                      type="text"
                      placeholder="Search categories..."
                      value={modalSearchQuery}
                      onChange={(e) => setModalSearchQuery(e.target.value)}
                      className="w-full h-10 pl-10 pr-4 rounded-lg border border-border bg-background text-sm outline-none focus:border-primary transition-colors"
                    />
                  </div>

                  <div className="flex flex-wrap gap-2 max-h-48 overflow-y-auto" data-lenis-prevent>
                    {categories
                      .filter((c) =>
                        c.name.toLowerCase().includes(modalSearchQuery.toLowerCase()) ||
                        c.slug.toLowerCase().includes(modalSearchQuery.toLowerCase())
                      )
                      .map((cat) => {
                        const selected = selectedCategories.includes(cat.slug);
                        return (
                          <button
                            key={cat.slug}
                            type="button"
                            onClick={() => toggleCategory(cat.slug)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-all cursor-pointer ${
                              selected
                                ? "bg-primary text-primary-foreground border-primary"
                                : "bg-background text-muted-foreground border-border hover:border-muted-foreground/30 hover:text-foreground"
                            }`}
                          >
                            {selected && <Check className="w-3 h-3" />}
                            {cat.name}
                          </button>
                        );
                      })}
                  </div>

                  <div className={`${selectedCategories.length === 0 ? "cursor-not-allowed" : ""}`}>
                    <Button
                      type="button"
                      className="w-full cursor-pointer"
                      onClick={handleGenerateInModal}
                      disabled={selectedCategories.length === 0}
                    >
                      <Sparkles className="w-4 h-4" />
                      {selectedCategories.length > 0
                        ? `Generate 3 Logos for ${selectedCategories.length} ${selectedCategories.length === 1 ? "category" : "categories"}`
                        : "Select categories to generate"}
                    </Button>
                  </div>
                </div>
              )}

              {modalGenerating && (
                <div className="space-y-3">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="w-full aspect-[4/1] rounded-xl bg-muted animate-pulse" />
                  ))}
                  <p className="text-xs text-muted-foreground text-center pt-1">Generating your logos...</p>
                </div>
              )}

              {modalAiLogos.length > 0 && (
                <div className="space-y-3">
                  <p className="text-sm font-medium text-foreground">Select your preferred logo</p>
                  <div className="grid grid-cols-1 gap-3">
                    {modalAiLogos.map((img, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setModalSelectedLogo(img)}
                        className={`w-full aspect-[4/1] rounded-xl border-2 overflow-hidden transition-all bg-white cursor-pointer ${
                          modalSelectedLogo === img
                            ? "border-primary ring-2 ring-primary/20"
                            : "border-border hover:border-muted-foreground/30"
                        }`}
                      >
                        <img src={img} alt={`Logo option ${i + 1}`} className="w-full h-full object-contain p-2" />
                      </button>
                    ))}
                  </div>

                  <div className="flex justify-end gap-3 pt-2">
                    <Button type="button" variant="outline" onClick={closeAiModal} className="cursor-pointer">
                      Cancel
                    </Button>
                    <Button
                      type="button"
                      onClick={confirmAiLogo}
                      disabled={!modalSelectedLogo}
                      className="cursor-pointer"
                    >
                      <Check className="w-4 h-4" />
                      Use Logo
                    </Button>
                  </div>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
