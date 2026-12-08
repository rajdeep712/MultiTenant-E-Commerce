"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import {
  Upload,
  Sparkles,
  Check,
  ArrowRight,
  ImageIcon,
  Search,
  X,
  LoaderIcon,
  Wand2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { VendorStatusCard } from "@/components/seller/vendor-status";
import type { VendorStatus } from "@/components/seller/onboarding/types";

interface StoreCategory {
  slug: string;
  name: string;
  icon: string;
}

/////==================================SPINNER LOADER=====================================
function Spinner({ className, ...props }: React.ComponentProps<"svg">) {
  return (
    <LoaderIcon
      role="status"
      aria-label="Loading"
      className={cn("size-4 animate-spin", className)}
      {...props}
    />
  );
}



export default function StoreSetupPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [generating, setGenerating] = useState(false);

  const [storeName, setStoreName] = useState("");
  const [storeSlug, setStoreSlug] = useState("");
  const [categories, setCategories] = useState<StoreCategory[]>([]);
  const [vendor, setVendor] = useState<VendorStatus | null>(null);

  const [logoMode, setLogoMode] = useState<"upload" | "ai">("upload");
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [aiLogos, setAiLogos] = useState<string[]>([]);
  const [selectedAiLogo, setSelectedAiLogo] = useState<string | null>(null);

  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState("");

  // AI modal state
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [modalGenerating, setModalGenerating] = useState(false);
  const [modalAiLogos, setModalAiLogos] = useState<string[]>([]);
  const [modalSelectedLogo, setModalSelectedLogo] = useState<string | null>(null);
  const [modalSearchQuery, setModalSearchQuery] = useState("");
  const abortRef = useRef<AbortController | null>(null);

  const isLogoReady = logoMode === "upload" ? !!logoFile : !!selectedAiLogo;
  const isReady = isLogoReady && selectedCategories.length > 0;



  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const statusRes = await api.get("/seller/status");
        if (cancelled) return;
        const page = statusRes.data.data?.pageToRender;

        if (page === "store-setup") {
          // Correct page — proceed with setup
          setVendor(
            statusRes.data.data?.vendor ||
              statusRes.data.data?.sellerApplication?.vendor ||
              null,
          );
          const stored = sessionStorage.getItem("store-setup");
          if (stored) {
            try {
              const data = JSON.parse(stored);
              setStoreName(data.storeName || "");
              setStoreSlug(data.storeSlug || "");
            } catch { }
          }
          // Fallback to status API if sessionStorage is empty
          const apiStoreName = statusRes.data.data?.sellerApplication?.storeName;
          const apiStoreSlug = statusRes.data.data?.sellerApplication?.storeSlug;
          if (apiStoreName) setStoreName(apiStoreName);
          if (apiStoreSlug) setStoreSlug(apiStoreSlug);

          const catRes = await api.get("/seller/categories");
          if (!cancelled && catRes.data.success) {
            setCategories(catRes.data.data || []);
          }
        } else if (page === "customization") {
          router.replace("/seller/store-customization");
          return;
        } else if (page === "completed") {
          window.location.href = "/dashboard";
          return;
        } else {
          router.replace("/");
          return;
        }
      } catch {
        if (!cancelled) router.replace("/");
        return;
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      abortRef.current?.abort();
      cancelled = true;
    };
  }, [router]);

  const refreshVendor = useCallback(async () => {
    try {
      const response = await api.get("/seller/status");
      const data = response.data.data;
      setVendor(data?.vendor || data?.sellerApplication?.vendor || null);
    } catch {
      // Keep the current vendor status if the refresh fails.
    }
  }, []);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      toast.error("Only JPEG, PNG and WEBP images are allowed.");
      return;
    }

    if (file.size > 1024 * 1024) {
      toast.error("File size must be under 1 MB.");
      return;
    }

    setLogoFile(file);
    setLogoPreview(URL.createObjectURL(file));
    setSelectedAiLogo(null);
    setAiLogos([]);
  };

  const startGeneration = useCallback(async (cats: string[]) => {
    abortRef.current = new AbortController();
    setModalGenerating(true);
    setModalAiLogos([]);
    setModalSelectedLogo(null);

    try {
      const res = await api.post("/seller/generate-logos",
        { storeName, categories: cats, storeDescription: "" },
        { signal: abortRef.current.signal },
      );

      if (res.data.success) {
        setModalAiLogos(res.data.data);
      } else {
        toast.error(res.data.message || "Failed to generate logos");
      }
    } catch (err: any) {
      if (err?.name !== "CanceledError" && err?.code !== "ERR_CANCELED") {
        toast.error("Failed to generate logos. Try uploading instead.");
      }
    } finally {
      setModalGenerating(false);
      abortRef.current = null;
    }
  }, [storeName]);

  const openAiModal = () => {
    abortRef.current?.abort();
    setModalAiLogos([]);
    setModalSelectedLogo(null);
    setModalGenerating(false);
    setModalSearchQuery("");
    setAiModalOpen(true);
  };

  const closeAiModal = () => {
    abortRef.current?.abort();
    setAiModalOpen(false);
    setModalGenerating(false);
    setModalAiLogos([]);
    setModalSelectedLogo(null);
  };

  const confirmAiLogo = () => {
    if (!modalSelectedLogo) return;
    setSelectedAiLogo(modalSelectedLogo);
    setAiLogos(modalAiLogos);
    setLogoMode("ai");
    setLogoFile(null);
    setLogoPreview(null);
    closeAiModal();
  };

  const handleGenerateInModal = () => {
    const cats = selectedCategories;
    if (cats.length === 0) {
      toast.error("Please select at least one category first.");
      return;
    }
    startGeneration(cats);
  };

  const toggleCategory = (slug: string) => {
    setSelectedCategories((prev) => {
      if (prev.includes(slug)) {
        return prev.filter((s) => s !== slug);
      }
      if (prev.length >= 5) {
        toast.error("Maximum 5 categories allowed.");
        return prev;
      }
      return [...prev, slug];
    });
  };

  const handleSubmit = async () => {
    if (!isReady) return;

    setSubmitting(true);

    const formData = new FormData();

    if (logoMode === "upload" && logoFile) {
      formData.append("logo", logoFile);
    } else if (logoMode === "ai" && selectedAiLogo) {
      formData.append("logoBase64", selectedAiLogo);
    }

    formData.append("categories", JSON.stringify(selectedCategories));

    try {
      const res = await api.post("/seller/store-setup", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      if (res.data.success) {
        toast.success("Store created successfully!");
        router.push("/seller/store-customization");
      } else {
        toast.error(res.data.message || "Failed to create store");
      }
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const filteredCategories = categories.filter(
    (c) =>
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.slug.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-background p-8 max-w-4xl mx-auto space-y-6">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-4 w-96" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mt-8">
          <Skeleton className="h-80 rounded-xl" />
          <Skeleton className="h-80 rounded-xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-4xl mx-auto px-4 py-10 space-y-10">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-display font-semibold tracking-tight">
            Set Up Your Store
          </h1>
          <p className="text-sm text-muted-foreground mt-1.5">
            Add a logo and choose categories for{" "}
            <span className="font-medium text-foreground">{storeName}</span>
          </p>
        </div>

        <VendorStatusCard vendor={vendor} onRefresh={refreshVendor} />

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
          {/* Left — Logo Section */}
          <div className="lg:col-span-2 space-y-5">
            <div>
              <h2 className="text-sm font-semibold">Store Logo</h2>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                Upload or generate with AI
              </p>
            </div>

            {/* Mode toggle */}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  abortRef.current?.abort();
                  setLogoMode("upload");
                }}
                className={`flex-1 flex items-center justify-center gap-2 text-sm h-9 rounded-lg border transition-colors ${logoMode === "upload"
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-background text-muted-foreground border-border hover:bg-accent"
                  }`}
              >
                <Upload className="w-4 h-4" />
                Upload
              </button>
              <button
                type="button"
                onClick={() => setLogoMode("ai")}
                className={`flex-1 flex items-center justify-center gap-2 text-sm h-9 rounded-lg border transition-colors ${logoMode === "ai"
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-background text-muted-foreground border-border hover:bg-accent"
                  }`}
              >
                <Sparkles className="w-4 h-4" />
                AI Generate
              </button>
            </div>

            <AnimatePresence mode="wait">
              {logoMode === "upload" ? (
                <motion.div
                  key="upload"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="space-y-4"
                >
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full aspect-square rounded-xl border-2 border-dashed border-border hover:border-primary/50 transition-colors flex flex-col items-center justify-center gap-3 bg-muted/30 hover:bg-muted/50 cursor-pointer"
                  >
                    {logoPreview ? (
                      <img
                        src={logoPreview}
                        alt="Logo preview"
                        className="w-48 h-48 object-contain"
                      />
                    ) : (
                      <>
                        <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center">
                          <ImageIcon className="w-5 h-5 text-muted-foreground" />
                        </div>
                        <div className="text-center">
                          <p className="text-sm font-medium">
                            Click to upload logo
                          </p>
                          <p className="text-[11px] text-muted-foreground mt-0.5">
                            PNG, JPEG or WEBP · Max 1 MB
                          </p>
                        </div>
                      </>
                    )}
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={handleFileSelect}
                  />
                  {logoFile && (
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                      {logoFile.name}
                      <button
                        type="button"
                        onClick={() => {
                          setLogoFile(null);
                          setLogoPreview(null);
                        }}
                        className="ml-auto text-muted-foreground hover:text-foreground"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </motion.div>
              ) : (
                <motion.div
                  key="ai"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="space-y-4"
                >
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full h-12 cursor-pointer"
                    onClick={openAiModal}
                  >
                    <Sparkles className="w-4 h-4" />
                    Generate with AI
                  </Button>

                  {aiLogos.length > 0 && (
                    <div className="space-y-3">
                      <p className="text-xs text-muted-foreground">Click to change</p>
                      <div className="grid grid-cols-3 gap-3">
                        {aiLogos.map((img, i) => (
                          <button
                            key={i}
                            type="button"
                            onClick={() => setSelectedAiLogo(img)}
                            className={`aspect-[4/1] rounded-lg border-2 overflow-hidden transition-all bg-white ${selectedAiLogo === img
                              ? "border-primary ring-2 ring-primary/20"
                              : "border-border hover:border-muted-foreground/30"
                              }`}
                          >
                            <img
                              src={img}
                              alt={`Logo option ${i + 1}`}
                              className="w-full h-full object-contain p-1"
                            />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Right — Categories Section */}
          <div className="lg:col-span-3 space-y-5">
            <div>
              <h2 className="text-sm font-semibold">Categories</h2>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                Select up to 5 categories that best describe your products
              </p>
            </div>

            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search categories..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-10 pl-10 pr-4 rounded-lg border border-border bg-background text-sm outline-none focus:border-primary transition-colors"
              />
            </div>

            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span>
                Selected: {selectedCategories.length}{" "}
                {selectedCategories.length === 1 ? "category" : "categories"}
              </span>
              <span className="text-muted-foreground/50">·</span>
              <span>Max: 5</span>
              <div className="ml-auto flex gap-1">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div
                    key={i}
                    className={`w-5 h-1.5 rounded-full transition-colors ${i < selectedCategories.length
                      ? "bg-primary"
                      : "bg-muted"
                      }`}
                  />
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-2 max-h-[320px] overflow-y-auto">
              {filteredCategories.length === 0 ? (
                <p className="text-sm text-muted-foreground py-8 w-full text-center">
                  No categories found
                </p>
              ) : (
                filteredCategories.map((cat) => {
                  const selected = selectedCategories.includes(cat.slug);
                  return (
                    <button
                      key={cat.slug}
                      type="button"
                      onClick={() => toggleCategory(cat.slug)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${selected
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-background text-muted-foreground border-border hover:border-muted-foreground/30 hover:text-foreground"
                        }`}
                    >
                      {selected && <Check className="w-3 h-3" />}
                      {cat.name}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Submit */}
        <div className={`flex justify-end pt-4 border-t border-border`}>
          <div className={`${submitting || !isReady ? "cursor-not-allowed" : ""}`}>
            <Button
              size="lg"
              disabled={!isReady || submitting}
              onClick={handleSubmit}
              className="rounded-lg cursor-pointer"
            >
              {submitting ? (
                <>
                  <Spinner />
                </>
              ) : (
                <>
                  Create Store
                  <ArrowRight className="w-4 h-4 ml-1" />
                </>
              )}
            </Button>
          </div>
        </div>
      </div>

      {/* AI Generation Modal */}
      <AnimatePresence>
        {aiModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm"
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
              {/* Header */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Wand2 className="w-5 h-5 text-primary" />
                  <h2 className="text-lg font-semibold text-foreground">Generate Logo with AI</h2>
                </div>
                <button
                  type="button"
                  onClick={closeAiModal}
                  className="p-1.5 rounded-lg hover:bg-accent text-muted-foreground hover:text-foreground transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Step 1: Category picker */}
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

                  {/* Progress dots */}
                  <div className="flex gap-1.5">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <div
                        key={i}
                        className={`h-1.5 flex-1 rounded-full transition-colors ${i < selectedCategories.length ? "bg-primary" : "bg-muted"
                          }`}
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
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${selected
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

              {/* Step 2: Generating — 3 shimmer placeholders */}
              {modalGenerating && (
                <div className="space-y-3">
                  {[1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className="w-full aspect-[4/1] rounded-xl bg-muted animate-pulse"
                    />
                  ))}
                  <p className="text-xs text-muted-foreground text-center pt-1">Generating your logos...</p>
                </div>
              )}

              {/* Step 3: Results */}
              {modalAiLogos.length > 0 && (
                <div className="space-y-3">
                  <p className="text-sm font-medium text-foreground">Select your preferred logo</p>
                  <div className="grid grid-cols-1 gap-3">
                    {modalAiLogos.map((img, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setModalSelectedLogo(img)}
                        className={`w-full aspect-[4/1] rounded-xl border-2 overflow-hidden transition-all bg-white ${modalSelectedLogo === img
                          ? "border-primary ring-2 ring-primary/20"
                          : "border-border hover:border-muted-foreground/30"
                          }`}
                      >
                        <img
                          src={img}
                          alt={`Logo option ${i + 1}`}
                          className="w-full h-full object-contain p-2"
                        />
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
    </div>
  );
}
