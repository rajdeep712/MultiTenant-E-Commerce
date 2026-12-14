"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  FileArchive,
  FileSpreadsheet,
  History,
  Image as ImageIcon,
  Info,
  Loader2,
  Search,
  ShieldCheck,
  UploadCloud,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import axios from "axios";
import { api } from "@/lib/api";
import { downloadProductsCsv } from "@/lib/product-export";
import { useDashboard } from "@/stores/dashboard-store";
import { Card, CardContent } from "@/components/ui/card";
import type {
  BulkImportJob,
  BulkImportStatus,
  ProductCategoryOption,
} from "@/lib/dashboard-types";

const MAX_CSV_BYTES = 5 * 1024 * 1024;
const MAX_ZIP_BYTES = 50 * 1024 * 1024;

const getErrorMessage = (error: unknown, fallback: string) => {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.message;
    if (typeof message === "string" && message) return message;
  }
  return fallback;
};

const formatBytes = (bytes: number) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const formatDate = (value: string) =>
  new Date(value).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  });

const STATUS_META: Record<
  BulkImportStatus,
  {
    label: string;
    className: string;
    icon: typeof Clock;
    spin?: boolean;
  }
> = {
  QUEUED: {
    label: "In progress",
    className: "bg-sky-500/10 text-sky-600 dark:text-sky-400",
    icon: Loader2,
    spin: true,
  },
  PROCESSING: {
    label: "In progress",
    className: "bg-sky-500/10 text-sky-600 dark:text-sky-400",
    icon: Loader2,
    spin: true,
  },
  COMPLETED: {
    label: "Completed",
    className: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    icon: CheckCircle2,
  },
  PARTIAL: {
    label: "Completed with issues",
    className: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
    icon: AlertTriangle,
  },
  FAILED: {
    label: "Failed",
    className: "bg-destructive/10 text-destructive",
    icon: XCircle,
  },
};

const COLUMN_HELP: {
  column: string;
  required: "Yes" | "First row" | "No";
  example: string;
  note: string;
}[] = [
    {
      column: "handle",
      required: "Yes",
      example: "samsung-galaxy-a35-5g",
      note: "Groups rows into one product. Rows with the same handle become variants of that product.",
    },
    {
      column: "title",
      required: "First row",
      example: "Samsung Galaxy A35 5G",
      note: "Product name. It is the same for all variants.",
    },
    {
      column: "brand",
      required: "First row",
      example: "Samsung",
      note: "Brand name of the product.",
    },
    {
      column: "category",
      required: "First row",
      example: "Electronics > Mobiles",
      note: "Must match a category from the Categories page. Use \"Parent > Child\" or the exact category name.",
    },
    {
      column: "description",
      required: "No",
      example: "6.6 inch Super AMOLED display",
      note: "Full product description.",
    },
    {
      column: "shipping_weight",
      required: "No",
      example: "0.2",
      note: "Weight in kilograms. Default is 0.",
    },
    {
      column: "tags",
      required: "No",
      example: "mobile;5g",
      note: "Separate tags with a semicolon.",
    },
    {
      column: "seo_title / seo_description",
      required: "No",
      example: "Buy Samsung Galaxy A35 5G",
      note: "Search title and description. The product title is used when empty.",
    },
    {
      column: "manufacturer",
      required: "First row",
      example: "Generic Name: Samsung A35; Country of Origin: India",
      note: "Manufacturer details for the whole product. Write Name: Value. Separate each entry with a semicolon. Empty is fine.",
    },
    {
      column: "warranty",
      required: "First row",
      example:
        "Warranty Summary: 1 year warranty; Covered in Warranty: Hardware defects",
      note: "Warranty details for the whole product. Write Name: Value. Separate each entry with a semicolon. Empty is fine.",
    },
    {
      column: "status",
      required: "No",
      example: "PUBLISHED",
      note: "PUBLISHED or DRAFT. Default is DRAFT. Draft products stay off the marketplace.",
    },
    {
      column: "variant_type / variant_value",
      required: "No",
      example: "Storage / 128 GB",
      note: "The option name and value for this row. Leave both empty for a single-variant product.",
    },
    {
      column: "sku",
      required: "No",
      example: "MKT-A35-128",
      note: "Keep it empty. The system makes the SKU on save. If you type a SKU, your value is used.",
    },
    {
      column: "actual_price",
      required: "No",
      example: "24999",
      note: "Compare-at price (MRP). Uses selling_price when empty.",
    },
    {
      column: "selling_price",
      required: "Yes",
      example: "21999",
      note: "Price the buyer pays. Numbers only, no currency symbol.",
    },
    {
      column: "return_period_days",
      required: "No",
      example: "7",
      note: "0, 7 or 14. Any other value becomes 7.",
    },
    {
      column: "quantity",
      required: "No",
      example: "25",
      note: "Stock left. Default is 0.",
    },
    {
      column: "low_stock_threshold",
      required: "No",
      example: "5",
      note: "Low stock alert level. Default is 5.",
    },
    {
      column: "specifications",
      required: "No",
      example: "Display > Size: 6.6 inch; Battery > Capacity: 5000 mAh",
      note: "Details for this one variant. Write Section > Name: Value. Without a section, the detail goes under General. Empty is fine.",
    },
    {
      column: "variant_status",
      required: "No",
      example: "IN_STOCK",
      note: "IN_STOCK, OUT_OF_STOCK or LOW_STOCK.",
    },
    {
      column: "images",
      required: "No",
      example: "galaxy-a35-128gb-1.jpg,galaxy-a35-128gb-2.jpg",
      note: "File names from the ZIP, separated by commas. The first image is the cover. Folder names inside the ZIP are ignored.",
    },
  ];

const VALUE_HELP: {
  column: string;
  title: string;
  note: string;
  values: { value: string; note: string }[];
}[] = [
    {
      column: "status",
      title: "Product status",
      note: "Sets if the product is live on the marketplace.",
      values: [
        {
          value: "PUBLISHED",
          note: "The product is live. Buyers can find it and buy it on the marketplace.",
        },
        {
          value: "DRAFT",
          note: "The product is saved but hidden. It stays off the marketplace. Use this while you still work on it. This is the default when the cell is empty.",
        },
      ],
    },
    {
      column: "variant_status",
      title: "Stock status of the variant",
      note: "Sets what the buyer sees about stock. It does not change the quantity number.",
      values: [
        {
          value: "IN_STOCK",
          note: "You have stock. The buyer can add the item to the cart. This is the default. If quantity is 0, the item still shows as out of stock.",
        },
        {
          value: "OUT_OF_STOCK",
          note: "The item shows as out of stock, even when quantity is more than 0. The buyer cannot buy it.",
        },
        {
          value: "LOW_STOCK",
          note: "The item shows a low stock label. The buyer can still buy it.",
        },
      ],
    },
    {
      column: "return_period_days",
      title: "Return window",
      note: "Sets how many days the buyer has to return the item.",
      values: [
        { value: "0", note: "No return for this item." },
        {
          value: "7",
          note: "The buyer can return the item within 7 days. This is the default, and any other number becomes 7.",
        },
        { value: "14", note: "The buyer can return the item within 14 days." },
      ],
    },
  ];

const MUST_KNOW: { number: string; title: string; note: string }[] = [
  {
    number: "1",
    title: "One handle is one product",
    note: "Rows with the same handle become variants of one product.",
  },
  {
    number: "2",
    title: "Fill the first row fully",
    note: "Write title, brand and category in the first row of each handle. Leave them empty in the other rows.",
  },
  {
    number: "3",
    title: "Keep the sku cell empty",
    note: "The system makes the SKU when you save the product.",
  },
  {
    number: "4",
    title: "Copy a real category name",
    note: "Use a name from the list below, exactly as it is written.",
  },
  {
    number: "5",
    title: "Write extra details with a colon",
    note: "Use Name: Value. For specifications, use Section > Name: Value. Separate entries with a semicolon.",
  },
];

const escapeCsv = (value: string) =>
  /[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;

const SAMPLE_HEADER = [
  "handle", "title", "brand", "category", "description", "shipping_weight",
  "tags", "seo_title", "seo_description", "manufacturer", "warranty", "status",
  "variant_type", "variant_value", "sku", "actual_price", "selling_price",
  "return_period_days", "quantity", "low_stock_threshold", "specifications",
  "variant_status", "images",
];

const SAMPLE_ROWS = (category: string) => [
  SAMPLE_HEADER,
  [
    "samsung-galaxy-a35-5g", "Samsung Galaxy A35 5G", "Samsung", category,
    "6.6 inch Super AMOLED display with a 50 MP camera", "0.2", "mobile;5g",
    "Samsung Galaxy A35 5G", "Buy the Samsung Galaxy A35 5G online",
    "Generic Name: Samsung Galaxy A35 5G; Country of Origin: India; Name and address of the Manufacturer: Samsung India Pvt Ltd, Gurugram",
    "Warranty Summary: 1 year manufacturer warranty; Covered in Warranty: Hardware defects; Not Covered in Warranty: Physical damage",
    "PUBLISHED", "Storage", "128 GB", "", "24999", "21999", "7", "25", "5",
    "Display > Size: 6.6 inch; Display > Type: Super AMOLED; Camera > Rear: 50 MP; Battery > Capacity: 5000 mAh",
    "IN_STOCK", "galaxy-a35-128gb-1.jpg,galaxy-a35-128gb-2.jpg",
  ],
  [
    "samsung-galaxy-a35-5g", "", "", "", "", "", "", "", "", "", "",
    "PUBLISHED", "Storage", "256 GB", "", "29999", "25999", "7", "18", "5",
    "Storage > Capacity: 256 GB", "IN_STOCK", "galaxy-a35-256gb-1.jpg",
  ],
  [
    "nike-air-zoom-pegasus-41", "Nike Air Zoom Pegasus 41", "Nike", category,
    "Daily running shoe with a responsive foam midsole", "0.3",
    "shoes;running", "", "", "Generic Name: Nike Air Zoom Pegasus 41; Country of Origin: Vietnam",
    "", "DRAFT", "", "", "", "8499", "7499", "14", "0",
    "3", "General > Closure: Lace-up; General > Sole: Rubber",
    "OUT_OF_STOCK", "pegasus-41-1.jpg",
  ],
];

const buildSampleCsv = (category: string) => {
  const rows = SAMPLE_ROWS(category);
  return `${rows.map((row) => row.map(escapeCsv).join(",")).join("\r\n")}\r\n`;
};

const downloadFile = (content: string, fileName: string, type: string) => {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};

function CardShell({
  icon: Icon,
  title,
  description,
  step,
  className,
  children,
}: {
  icon: typeof Clock;
  title: string;
  description?: string;
  step?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Card className={`border-border bg-card shadow-sm ${className ?? ""}`}>
      <CardContent className="space-y-4 p-5">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Icon className="h-4 w-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              {step && (
                <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-primary">
                  {step}
                </span>
              )}
              <h2 className="text-base font-bold text-foreground">{title}</h2>
            </div>
            {description && (
              <p className="mt-0.5 text-[13px] leading-relaxed text-muted-foreground">
                {description}
              </p>
            )}
          </div>
        </div>
        {children}
      </CardContent>
    </Card>
  );
}

function StatusBadge({ status }: { status: BulkImportStatus }) {
  const meta = STATUS_META[status];
  const Icon = meta.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-semibold ${meta.className}`}
    >
      <Icon className={`h-3 w-3 ${meta.spin ? "animate-spin" : ""}`} />
      {meta.label}
    </span>
  );
}

function FileTile({
  number,
  icon: Icon,
  name,
  required,
  holds,
  detail,
  accent,
}: {
  number: string;
  icon: typeof Clock;
  name: string;
  required: boolean;
  holds: string;
  detail: string;
  accent: string;
}) {
  return (
    <div className="rounded-xl border border-border bg-background p-3">
      <div className="flex items-start gap-2.5">
        <div
          className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg ${accent}`}
        >
          <Icon className="h-4 w-4" />
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-bold text-muted-foreground">
              FILE {number}
            </span>
            <span className="font-mono text-xs font-semibold text-foreground">
              {name}
            </span>
            <span
              className={
                required
                  ? "rounded-full bg-destructive/10 px-1.5 py-0.5 text-[9px] font-bold uppercase text-destructive"
                  : "rounded-full bg-muted px-1.5 py-0.5 text-[9px] font-bold uppercase text-muted-foreground"
              }
            >
              {required ? "Required" : "Optional"}
            </span>
          </div>
          <p className="mt-1 text-xs font-medium text-foreground">{holds}</p>
          <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
            {detail}
          </p>
        </div>
      </div>
    </div>
  );
}

function CheckLine({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-2 text-xs leading-relaxed text-foreground">
      <Check className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-emerald-500" />
      <span>{children}</span>
    </li>
  );
}

export function ImportExportPage() {
  const activeStore = useDashboard((state) => state.activeStore);
  const [categories, setCategories] = useState<ProductCategoryOption[]>([]);
  const [jobs, setJobs] = useState<BulkImportJob[]>([]);
  const [loadingJobs, setLoadingJobs] = useState(true);
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [zipFile, setZipFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [exportingAll, setExportingAll] = useState(false);
  const [openJob, setOpenJob] = useState<string | null>(null);
  const [categoryQuery, setCategoryQuery] = useState("");
  const [uploadPulse, setUploadPulse] = useState(0);
  const csvInput = useRef<HTMLInputElement | null>(null);
  const zipInput = useRef<HTMLInputElement | null>(null);
  const uploadCard = useRef<HTMLDivElement | null>(null);

  const showUpload = () => {
    setUploadPulse((count) => count + 1);
    uploadCard.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  useEffect(() => {
    if (uploadPulse === 0) return;
    const timer = setTimeout(() => setUploadPulse(0), 2600);
    return () => clearTimeout(timer);
  }, [uploadPulse]);

  const sampleCategory = useMemo(() => {
    const leaf =
      categories.find((category) => category.type === "LEAF") ?? categories[0];
    if (!leaf) return "Electronics > Mobiles";
    return leaf.parentName ? `${leaf.parentName} > ${leaf.name}` : leaf.name;
  }, [categories]);

  const loadJobs = useCallback(async () => {
    try {
      const response = await api.get("/dashboard/products/bulk-import", {
        params: { limit: 10 },
      });
      setJobs((response.data.data ?? []) as BulkImportJob[]);
    } catch {
      // Keep the last list. The next poll will try again.
    } finally {
      setLoadingJobs(false);
    }
  }, []);

  useEffect(() => {
    if (!activeStore) return;
    void loadJobs();
  }, [activeStore, loadJobs]);

  useEffect(() => {
    if (!activeStore) return;
    api
      .get("/dashboard/products/options")
      .then((response) => {
        setCategories(
          (response.data.data?.categories ?? []) as ProductCategoryOption[],
        );
      })
      .catch(() => setCategories([]));
  }, [activeStore]);

  const hasActiveJob = jobs.some(
    (job) => job.status === "QUEUED" || job.status === "PROCESSING",
  );

  useEffect(() => {
    if (!hasActiveJob) return;
    const timer = setInterval(() => {
      void loadJobs();
    }, 3000);
    return () => clearInterval(timer);
  }, [hasActiveJob, loadJobs]);

  const pickCsv = (file: File | null) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".csv")) {
      toast.error("Choose a .csv file.");
      return;
    }
    if (file.size > MAX_CSV_BYTES) {
      toast.error("The CSV file is larger than 5 MB.");
      return;
    }
    setCsvFile(file);
  };

  const pickZip = (file: File | null) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".zip")) {
      toast.error("Choose a .zip file.");
      return;
    }
    if (file.size > MAX_ZIP_BYTES) {
      toast.error("The ZIP file is larger than 50 MB.");
      return;
    }
    setZipFile(file);
  };

  const handleUpload = async () => {
    if (!csvFile) {
      toast.error("Choose the product CSV file first.");
      return;
    }

    setUploading(true);

    try {
      const formData = new FormData();
      formData.append("csv", csvFile);
      if (zipFile) formData.append("imagesZip", zipFile);

      const response = await api.post(
        "/dashboard/products/bulk-import",
        formData,
      );

      const job = response.data.data as BulkImportJob;
      setJobs((current) => [job, ...current]);
      setCsvFile(null);
      setZipFile(null);
      if (csvInput.current) csvInput.current.value = "";
      if (zipInput.current) zipInput.current.value = "";
      toast.success("Upload received. The import is running in the background.");
    } catch (error) {
      toast.error(
        getErrorMessage(error, "Could not start the upload. Try again."),
      );
    } finally {
      setUploading(false);
    }
  };

  const handleExportAll = async () => {
    if (exportingAll) return;
    setExportingAll(true);

    try {
      const count = await downloadProductsCsv({});
      if (count === 0) {
        toast.info("There are no products to export.");
        return;
      }
      toast.success(
        `Downloaded ${count.toLocaleString("en-IN")} product${count === 1 ? "" : "s"}.`,
      );
    } catch (error) {
      toast.error(
        getErrorMessage(error, "Could not export the products. Try again."),
      );
    } finally {
      setExportingAll(false);
    }
  };

  const categoryLabels = useMemo(() => {
    const labels = categories.map((category) =>
      category.parentName && category.type === "LEAF"
        ? `${category.parentName} > ${category.name}`
        : category.name,
    );
    return [...new Set(labels)].sort((a, b) => a.localeCompare(b));
  }, [categories]);

  const filteredCategories = useMemo(() => {
    const query = categoryQuery.trim().toLowerCase();
    if (!query) return categoryLabels;
    return categoryLabels.filter((label) =>
      label.toLowerCase().includes(query),
    );
  }, [categoryLabels, categoryQuery]);

  const copyCategory = async (label: string) => {
    try {
      await navigator.clipboard.writeText(label);
      toast.success(`Copied "${label}".`);
    } catch {
      toast.error("Could not copy. Select the name and copy it by hand.");
    }
  };

  const previewRows = useMemo(() => {
    const rows = SAMPLE_ROWS(sampleCategory);
    return rows.slice(1).map((row) => {
      const cell = Object.fromEntries(
        SAMPLE_HEADER.map((column, index) => [column, row[index] ?? ""]),
      );

      return {
        handle: cell.handle,
        title: cell.title || "same as above",
        variant: cell.variant_value
          ? `${cell.variant_type}: ${cell.variant_value}`
          : "no variant",
        price: cell.selling_price,
        quantity: cell.quantity,
        images: cell.images,
      };
    });
  }, [sampleCategory]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold text-foreground">Import &amp; Export</h1>
        <p className="text-sm text-muted-foreground">
          Add many products at once from a CSV file. Download your catalog as a
          CSV file.
        </p>
      </div>

      <Card className="border-border bg-card shadow-sm">
        <CardContent className="space-y-3 p-5">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Info className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-foreground">
                A bulk upload uses two files
              </h2>
              <p className="mt-0.5 text-[13px] leading-relaxed text-muted-foreground">
                The CSV holds the product details. The ZIP holds the photos. The
                CSV finds each photo by its file name. You can upload the CSV
                alone if your products have no photos yet.
              </p>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <FileTile
              number="1"
              icon={FileSpreadsheet}
              name="products.csv"
              required
              holds="Your product list"
              detail="One row for each variant. Same handle in many rows makes one product with many variants."
              accent="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
            />
            <FileTile
              number="2"
              icon={FileArchive}
              name="images.zip"
              required={false}
              holds="Your product photos"
              detail="One ZIP with all the photos. The images column in the CSV lists the photo file names."
              accent="bg-sky-500/10 text-sky-600 dark:text-sky-400"
            />
          </div>
        </CardContent>
      </Card>

      <Card className="border-2 border-primary/30 bg-card shadow-sm">
        <CardContent className="space-y-3 p-5">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-primary" />
            <h2 className="text-base font-bold text-foreground">
              Read these {MUST_KNOW.length} rules first
            </h2>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {MUST_KNOW.map((rule) => (
              <div
                key={rule.title}
                className="flex items-start gap-2.5 rounded-xl bg-muted/60 p-3"
              >
                <span className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-foreground text-[11px] font-bold text-background">
                  {rule.number}
                </span>
                <div>
                  <p className="text-sm font-bold text-foreground">
                    {rule.title}
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-foreground/80">
                    {rule.note}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-5 xl:grid-cols-3">
        <div className="space-y-5 xl:col-span-2">
          <CardShell
            icon={FileSpreadsheet}
            step="Step 1"
            title="Prepare the product CSV"
            description="Download the sample file, then replace the example rows with your products."
          >
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-muted/40 p-3">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-foreground">
                  Start from the sample CSV
                </p>
                <p className="text-[11px] text-muted-foreground">
                  Two products: one has two variants. The second is a draft.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  downloadFile(
                    buildSampleCsv(sampleCategory),
                    "product-import-sample.csv",
                    "text/csv;charset=utf-8",
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" /> Download sample CSV
              </button>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-foreground">
                This is what the sample file holds
              </p>
              <div className="overflow-x-auto rounded-xl border border-border">
                <table className="w-full min-w-[560px] text-left text-[11px]">
                  <thead className="bg-muted/50 text-[10px] uppercase tracking-wide text-muted-foreground">
                    <tr>
                      <th className="px-2.5 py-2 font-medium">handle</th>
                      <th className="px-2.5 py-2 font-medium">title</th>
                      <th className="px-2.5 py-2 font-medium">variant</th>
                      <th className="px-2.5 py-2 font-medium">selling_price</th>
                      <th className="px-2.5 py-2 font-medium">quantity</th>
                      <th className="px-2.5 py-2 font-medium">images</th>
                    </tr>
                  </thead>
                  <tbody>
                    {previewRows.map((row, index) => (
                      <tr
                        key={`${row.handle}-${index}`}
                        className="border-t border-border/60"
                      >
                        <td className="px-2.5 py-2 font-mono text-foreground">
                          {row.handle}
                        </td>
                        <td className="px-2.5 py-2 text-muted-foreground">
                          {row.title}
                        </td>
                        <td className="px-2.5 py-2 text-muted-foreground">
                          {row.variant}
                        </td>
                        <td className="px-2.5 py-2 text-foreground">
                          ₹{row.price}
                        </td>
                        <td className="px-2.5 py-2 text-muted-foreground">
                          {row.quantity}
                        </td>
                        <td className="px-2.5 py-2 font-mono text-muted-foreground">
                          {row.images || "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                The file has more columns. They are all listed at the bottom of
                this page. Only{" "}
                <span className="font-mono text-foreground">handle</span>,{" "}
                <span className="font-mono text-foreground">title</span> and{" "}
                <span className="font-mono text-foreground">selling_price</span>{" "}
                are needed to start.
              </p>
            </div>

            <div>
              <p className="mb-1.5 text-xs font-semibold text-foreground">
                Rules for the CSV
              </p>
              <ul className="space-y-1.5">
                <CheckLine>
                  One row is one variant. Add the same{" "}
                  <span className="font-mono">handle</span> to rows that belong
                  to the same product.
                </CheckLine>
                <CheckLine>
                  Write the title, brand and category in the first row of each
                  handle. Leave them empty in the other rows.
                </CheckLine>
                <CheckLine>
                  Use a category from the Categories page. Write{" "}
                  <span className="font-mono">Parent &gt; Child</span> or the
                  exact category name.
                </CheckLine>
                <CheckLine>
                  Write prices as numbers only: <span className="font-mono">21999</span>,
                  not <span className="font-mono">₹21,999</span>.
                </CheckLine>
                <CheckLine>
                  Do not rename the header row. Save the file as CSV (UTF-8).
                </CheckLine>
              </ul>
            </div>

            <div className="rounded-xl border border-border bg-muted/40 p-3">
              <p className="text-sm font-bold text-foreground">
                Manufacturer, warranty and specifications
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                Three optional columns. Write each one in a single cell with a
                simple pattern. The sample CSV above shows all three.
              </p>

              <div className="mt-2 overflow-x-auto rounded-lg border border-border bg-background">
                <table className="w-full min-w-[620px] text-left text-[11px]">
                  <thead className="bg-muted/50 text-[10px] uppercase tracking-wide text-muted-foreground">
                    <tr>
                      <th className="px-2.5 py-1.5 font-medium">Column</th>
                      <th className="px-2.5 py-1.5 font-medium">Write it in</th>
                      <th className="px-2.5 py-1.5 font-medium">Example cell</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-t border-border/60">
                      <td className="px-2.5 py-1.5 font-mono text-foreground">
                        manufacturer
                      </td>
                      <td className="px-2.5 py-1.5 text-muted-foreground">
                        First row
                      </td>
                      <td className="px-2.5 py-1.5 font-mono text-[10px] text-foreground">
                        Generic Name: Samsung A35; Country of Origin: India
                      </td>
                    </tr>
                    <tr className="border-t border-border/60">
                      <td className="px-2.5 py-1.5 font-mono text-foreground">
                        warranty
                      </td>
                      <td className="px-2.5 py-1.5 text-muted-foreground">
                        First row
                      </td>
                      <td className="px-2.5 py-1.5 font-mono text-[10px] text-foreground">
                        Warranty Summary: 1 year warranty; Covered in Warranty:
                        Hardware defects
                      </td>
                    </tr>
                    <tr className="border-t border-border/60">
                      <td className="px-2.5 py-1.5 font-mono text-foreground">
                        specifications
                      </td>
                      <td className="px-2.5 py-1.5 text-muted-foreground">
                        Every variant row
                      </td>
                      <td className="px-2.5 py-1.5 font-mono text-[10px] text-foreground">
                        Display &gt; Size: 6.6 inch; Battery &gt; Capacity: 5000
                        mAh
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <ul className="mt-2 space-y-1">
                <CheckLine>
                  For manufacturer and warranty, write{" "}
                  <span className="font-mono">Name: Value</span>. Start each
                  new entry with a semicolon.
                </CheckLine>
                <CheckLine>
                  For specifications, write{" "}
                  <span className="font-mono">Section &gt; Name: Value</span>.
                  Without a section, the detail goes under{" "}
                  <span className="font-mono">General</span>.
                </CheckLine>
                <CheckLine>
                  The colon is required. Do not use a semicolon inside a value.
                </CheckLine>
                <CheckLine>
                  Empty cells are fine. The product is still created.
                </CheckLine>
                <CheckLine>
                  If a cell has a comma, put the whole cell in quotes. The
                  sample shows the quotes.
                </CheckLine>
              </ul>
            </div>

            <div className="flex items-start gap-2.5 rounded-xl border-l-4 border-primary bg-primary/5 p-3">
              <Info className="mt-0.5 h-4 w-4 flex-shrink-0 text-primary" />
              <div>
                <p className="text-sm font-bold text-foreground">
                  Keep the sku cell empty
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-foreground/80">
                  The system makes the SKU when you save the product. Leave the
                  cell blank for every row. If you type a SKU, the system uses
                  your value.
                </p>
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1">
                <p className="text-sm font-bold text-foreground">
                  Valid category names{" "}
                  {categoryLabels.length > 0 && (
                    <span className="text-muted-foreground">
                      ({categoryLabels.length})
                    </span>
                  )}
                </p>
                <span className="text-[10px] text-muted-foreground">
                  Click a name to copy it
                </span>
              </div>

              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="text"
                  value={categoryQuery}
                  onChange={(event) => setCategoryQuery(event.target.value)}
                  placeholder="Search a category, for example Mobile"
                  className="w-full rounded-lg border border-border bg-background py-2 pl-8 pr-3 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              <div className="mt-2 max-h-56 overflow-y-auto rounded-xl border border-border">
                {categoryLabels.length === 0 ? (
                  <p className="px-3 py-3 text-[11px] text-muted-foreground">
                    Category names load from the Categories page. Open that
                    page and add a category first.
                  </p>
                ) : filteredCategories.length === 0 ? (
                  <p className="px-3 py-3 text-[11px] text-muted-foreground">
                    No category matches{" "}
                    <span className="font-mono text-foreground">
                      {categoryQuery}
                    </span>
                    . Check the spelling or clear the search.
                  </p>
                ) : (
                  <ul className="divide-y divide-border/60">
                    {filteredCategories.map((label) => (
                      <li key={label}>
                        <button
                          type="button"
                          onClick={() => void copyCategory(label)}
                          className="flex w-full items-center justify-between gap-2 px-3 py-1.5 text-left text-[11px] text-foreground hover:bg-muted/50 cursor-pointer"
                        >
                          <span className="truncate font-mono">{label}</span>
                          <Copy className="h-3 w-3 flex-shrink-0 text-muted-foreground" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">
                Copy a name and paste it in the{" "}
                <span className="font-mono text-foreground">category</span>{" "}
                column. A name with{" "}
                <span className="font-mono text-foreground">&gt;</span> has a
                parent part. Write it exactly as shown.
              </p>
            </div>
          </CardShell>

          <CardShell
            icon={ImageIcon}
            step="Step 2"
            title="Prepare the images ZIP"
            description="Give each photo a simple file name. Write those names in the images column."
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-border bg-muted/40 p-3">
                <p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                  In the CSV, images cell
                </p>
                <p className="mt-1 break-all font-mono text-[11px] text-foreground">
                  galaxy-a35-128gb-1.jpg,
                  galaxy-a35-128gb-2.jpg
                </p>
              </div>
              <div className="rounded-xl border border-border bg-muted/40 p-3">
                <p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                  In the ZIP, file names
                </p>
                <p className="mt-1 break-all font-mono text-[11px] text-foreground">
                  galaxy-a35-128gb-1.jpg,
                  galaxy-a35-128gb-2.jpg
                </p>
              </div>
            </div>

            <ol className="space-y-2 text-xs leading-relaxed text-foreground">
              <li>
                <span className="font-semibold">1.</span> Put all photos in one
                folder. Folders inside the ZIP work, but each file name must be
                unique.
              </li>
              <li>
                <span className="font-semibold">2.</span> Name each photo like{" "}
                <code className="rounded bg-muted px-1 py-0.5 text-[11px]">
                  galaxy-a35-128gb-1.jpg
                </code>
                . Use letters, numbers and hyphens.
              </li>
              <li>
                <span className="font-semibold">3.</span> Write the names in the
                images column of the row. Separate them with commas. The first
                name is the cover photo.
              </li>
              <li>
                <span className="font-semibold">4.</span> Windows: select the
                photos, right click, then{" "}
                <strong>Send to → Compressed (zipped) folder</strong>. Mac:
                select the photos, right click, then <strong>Compress</strong>.
              </li>
              <li>
                <span className="font-semibold">5.</span> JPEG, PNG and WEBP
                only. Keep each photo under 5 MB.
              </li>
            </ol>

            <div className="flex items-start gap-2 rounded-xl border border-border bg-muted/40 p-3 text-[11px] leading-relaxed text-muted-foreground">
              <Info className="mt-0.5 h-3.5 w-3.5 flex-shrink-0" />
              No ZIP? Leave the images column empty. The product is still
              created, and you can add photos later on the product page.
            </div>
          </CardShell>

          <CardShell
            icon={UploadCloud}
            step="Step 3"
            title="Start the upload"
            description="Upload the csv and the images zip file and the products will be processed in the background."
          >
            <button
              type="button"
              onClick={showUpload}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-primary px-4 py-2.5 text-xs font-semibold text-primary-foreground transition hover:opacity-90 cursor-pointer"
            >
              <UploadCloud className="h-3.5 w-3.5" />
              Start uploading
            </button>

            <p className="text-[11px] leading-relaxed text-muted-foreground">
              Select the CSV first, then the ZIP if you have one. The import runs
              in the background, so you can close this page.
            </p>
          </CardShell>
        </div>

        <div className="space-y-5">
          <div ref={uploadCard}>
            <CardShell
              icon={UploadCloud}
              title="Upload and start"
              description="Select the CSV first, then the ZIP if you have one."
              className={
                uploadPulse > 0
                  ? "border-2 border-primary ring-4 ring-primary/25 shadow-lg"
                  : "border-2 border-primary/30"
              }
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-dashed border-border bg-background p-3 hover:border-primary">
                  <div className="flex items-center gap-2">
                    <FileSpreadsheet className="h-4 w-4 text-primary" />
                    <p className="text-xs font-semibold text-foreground">
                      Product CSV
                    </p>
                    <span className="text-[10px] text-destructive">Required</span>
                  </div>
                  <input
                    ref={csvInput}
                    type="file"
                    accept=".csv,text/csv"
                    onChange={(event) => pickCsv(event.target.files?.[0] ?? null)}
                    className="mt-2 block w-full text-[11px] text-muted-foreground file:mr-2 file:rounded-lg file:border-0 file:bg-primary/10 file:px-2.5 file:py-1.5 file:text-[11px] file:font-semibold file:text-primary hover:file:opacity-90 cursor-pointer"
                  />
                  <p className="mt-1.5 truncate text-[10px] text-muted-foreground">
                    {csvFile
                      ? `${csvFile.name} · ${formatBytes(csvFile.size)}`
                      : "Max 5 MB, up to 1000 rows."}
                  </p>
                </div>

                <div className="rounded-xl border border-dashed border-border bg-background p-3 hover:border-primary">
                  <div className="flex items-center gap-2">
                    <FileArchive className="h-4 w-4 text-primary" />
                    <p className="text-xs font-semibold text-foreground">
                      Images ZIP
                    </p>
                    <span className="text-[10px] text-muted-foreground">
                      Optional
                    </span>
                  </div>
                  <input
                    ref={zipInput}
                    type="file"
                    accept=".zip,application/zip"
                    onChange={(event) => pickZip(event.target.files?.[0] ?? null)}
                    className="mt-2 block w-full text-[11px] text-muted-foreground file:mr-2 file:rounded-lg file:border-0 file:bg-primary/10 file:px-2.5 file:py-1.5 file:text-[11px] file:font-semibold file:text-primary hover:file:opacity-90 cursor-pointer"
                  />
                  <p className="mt-1.5 truncate text-[10px] text-muted-foreground">
                    {zipFile
                      ? `${zipFile.name} · ${formatBytes(zipFile.size)}`
                      : "Max 50 MB, 500 images, 5 MB per image."}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleUpload}
                disabled={!csvFile || uploading}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-primary px-4 py-2.5 text-xs font-semibold text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {uploading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <UploadCloud className="h-3.5 w-3.5" />
                )}
                {uploading ? "Uploading..." : "Start bulk upload"}
              </button>

              <p className="text-[11px] leading-relaxed text-muted-foreground">
                The upload history on this page shows <strong>In progress</strong>{" "}
                while the import runs. When it shows <strong>Completed</strong>,
                the products are in your catalog. Open the Products page to see
                them.
              </p>
            </CardShell>
          </div>

          <CardShell
            icon={History}
            title="Upload history"
            description="Status of each bulk upload. This list updates by itself."
          >
            {loadingJobs ? (
              <div className="flex items-center gap-2 py-4 text-xs text-muted-foreground">
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading uploads...
              </div>
            ) : jobs.length === 0 ? (
              <p className="rounded-xl border border-border bg-muted/40 p-3 text-xs text-muted-foreground">
                No bulk uploads yet. Upload a CSV to start.
              </p>
            ) : (
              <div className="space-y-2">
                {jobs.map((job) => {
                  const percent =
                    job.totalRows > 0
                      ? Math.min(
                        100,
                        Math.round((job.processedRows / job.totalRows) * 100),
                      )
                      : 0;
                  const inProgress =
                    job.status === "QUEUED" || job.status === "PROCESSING";
                  const expanded = openJob === job.id;

                  return (
                    <div
                      key={job.id}
                      className="rounded-xl border border-border bg-background p-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-foreground">
                            {job.fileName}
                          </p>
                          <p className="text-[10px] text-muted-foreground">
                            {formatDate(job.createdAt)}
                          </p>
                        </div>
                        <StatusBadge status={job.status} />
                      </div>

                      {inProgress && (
                        <div className="mt-2">
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                            <div
                              className="h-full rounded-full bg-primary transition-all"
                              style={{ width: `${percent}%` }}
                            />
                          </div>
                          <p className="mt-1 text-[10px] text-muted-foreground">
                            {job.processedRows} of {job.totalRows} rows processed
                          </p>
                        </div>
                      )}

                      <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-muted-foreground">
                        <span>{job.totalRows} rows</span>
                        <span>{job.createdCount} products created</span>
                        {job.imageCount > 0 && (
                          <span>{job.imageCount} images</span>
                        )}
                        {job.failedCount > 0 && (
                          <span className="text-destructive">
                            {job.failedCount} failed
                          </span>
                        )}
                      </div>

                      {job.errors && job.errors.length > 0 && (
                        <div className="mt-2">
                          <button
                            type="button"
                            onClick={() => setOpenJob(expanded ? null : job.id)}
                            className="text-[10px] font-semibold text-primary hover:underline"
                          >
                            {expanded ? "Hide issues" : `Show ${job.errors.length} issue${job.errors.length === 1 ? "" : "s"}`}
                          </button>
                          {expanded && (
                            <ul className="mt-1.5 space-y-1 rounded-lg border border-border bg-muted/40 p-2">
                              {job.errors.slice(0, 20).map((issue, index) => (
                                <li
                                  key={`${issue.handle}-${index}`}
                                  className="text-[10px] leading-relaxed text-muted-foreground"
                                >
                                  <span className="font-semibold text-foreground">
                                    {issue.handle}
                                  </span>
                                  : {issue.message}
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </CardShell>

          <CardShell
            icon={Download}
            title="Export products"
            description="Download your whole catalog as one CSV file."
          >
            <button
              type="button"
              onClick={handleExportAll}
              disabled={exportingAll}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-primary px-4 py-2.5 text-xs font-semibold text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
            >
              {exportingAll ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Download className="h-3.5 w-3.5" />
              )}
              {exportingAll ? "Preparing CSV..." : "Download all products CSV"}
            </button>

            <p className="text-[11px] leading-relaxed text-muted-foreground">
              The file is named{" "}
              <span className="font-mono text-foreground">
                products-YYYY-MM-DD.csv
              </span>{" "}
              and opens in Excel and Google Sheets. It holds price, discount,
              stock left, units sold, revenue, status, SKU and image links.
            </p>

            <div className="flex items-start gap-2 rounded-xl border border-border bg-muted/40 p-3">
              <ArrowRight className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-primary" />
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                Want only some products?{" "}
                <Link
                  href="/products"
                  className="font-semibold text-primary hover:underline"
                >
                  Open the Products page
                </Link>
                , tick the products, then click Export CSV.
              </p>
            </div>
          </CardShell>

          <CardShell
            icon={ShieldCheck}
            title="Safety limits"
            description="Every upload is checked on the server before it is processed."
          >
            <ul className="space-y-1.5 text-[11px] leading-relaxed text-foreground">
              <li>• CSV: 5 MB maximum, 1000 rows maximum.</li>
              <li>• ZIP: 50 MB maximum, 500 images, 5 MB per image.</li>
              <li>• JPEG, PNG and WEBP only. Other files are skipped.</li>
              <li>
                • Images shrink to 1600 px and go to Cloudinary, same as the Add
                Product page.
              </li>
              <li>
                • A bad row is skipped and listed in the history. Good rows are
                still saved.
              </li>
            </ul>
          </CardShell>
        </div>
      </div>

      <CardShell
        icon={FileSpreadsheet}
        title="Valid values for the status columns"
        description="Use these words with capital letters. Do not add extra words."
      >
        <div className="grid gap-3 md:grid-cols-3">
          {VALUE_HELP.map((group) => (
            <div
              key={group.column}
              className="space-y-2 rounded-xl border-2 border-border bg-background p-3"
            >
              <div>
                <p className="font-mono text-xs font-bold text-primary">
                  {group.column}
                </p>
                <p className="text-sm font-bold text-foreground">
                  {group.title}
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-foreground/80">
                  {group.note}
                </p>
              </div>
              <ul className="space-y-1.5">
                {group.values.map((item) => (
                  <li key={item.value} className="rounded-lg bg-muted/60 p-2">
                    <span className="font-mono text-xs font-bold text-foreground">
                      {item.value}
                    </span>
                    <p className="mt-0.5 text-xs leading-relaxed text-foreground/80">
                      {item.note}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="flex items-start gap-2.5 rounded-xl border-l-4 border-primary bg-primary/5 p-3">
          <Info className="mt-0.5 h-4 w-4 flex-shrink-0 text-primary" />
          <div>
            <p className="text-sm font-bold text-foreground">
              variant_status and status are two different columns
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-foreground/80">
              <span className="font-mono font-semibold">status</span> hides or
              shows the whole product.{" "}
              <span className="font-mono font-semibold">variant_status</span>{" "}
              tells the buyer about stock for that one variant. Leave both
              cells empty to use the defaults: DRAFT and IN_STOCK.
            </p>
          </div>
        </div>
      </CardShell>

      <CardShell
        icon={FileSpreadsheet}
        title="All CSV columns"
        description="One row for each variant. Group fields are read from the first row of each handle."
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-xs">
            <thead>
              <tr className="border-b border-border text-[10px] uppercase tracking-wide text-muted-foreground">
                <th className="py-2 pr-3 font-medium">Column</th>
                <th className="py-2 pr-3 font-medium">Required</th>
                <th className="py-2 pr-3 font-medium">Example</th>
                <th className="py-2 font-medium">What it does</th>
              </tr>
            </thead>
            <tbody>
              {COLUMN_HELP.map((row) => (
                <tr
                  key={row.column}
                  className="border-b border-border/50 last:border-0"
                >
                  <td className="py-2 pr-3 font-mono text-[11px] text-foreground">
                    {row.column}
                  </td>
                  <td className="py-2 pr-3">
                    <span
                      className={
                        row.required === "Yes"
                          ? "text-[10px] font-semibold text-destructive"
                          : "text-[10px] text-muted-foreground"
                      }
                    >
                      {row.required}
                    </span>
                  </td>
                  <td className="py-2 pr-3 text-[11px] text-muted-foreground">
                    {row.example}
                  </td>
                  <td className="py-2 text-[11px] leading-relaxed text-muted-foreground">
                    {row.note}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardShell>
    </div>
  );
}
