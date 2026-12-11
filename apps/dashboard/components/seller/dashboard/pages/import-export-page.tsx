"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Download,
  FileArchive,
  FileSpreadsheet,
  History,
  Image as ImageIcon,
  Info,
  Loader2,
  ShieldCheck,
  UploadCloud,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import axios from "axios";
import { api } from "@/lib/api";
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
    note: "Leave empty to auto-generate the SKU on save.",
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

const escapeCsv = (value: string) =>
  /[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;

const buildSampleCsv = (category: string) => {
  const rows = [
    [
      "handle", "title", "brand", "category", "description", "shipping_weight",
      "tags", "seo_title", "seo_description", "status", "variant_type",
      "variant_value", "sku", "actual_price", "selling_price",
      "return_period_days", "quantity", "low_stock_threshold",
      "variant_status", "images",
    ],
    [
      "samsung-galaxy-a35-5g", "Samsung Galaxy A35 5G", "Samsung", category,
      "6.6 inch Super AMOLED display with a 50 MP camera", "0.2", "mobile;5g",
      "Samsung Galaxy A35 5G", "Buy the Samsung Galaxy A35 5G online",
      "PUBLISHED", "Storage", "128 GB", "", "24999", "21999", "7", "25", "5",
      "IN_STOCK", "galaxy-a35-128gb-1.jpg,galaxy-a35-128gb-2.jpg",
    ],
    [
      "samsung-galaxy-a35-5g", "", "", "", "", "", "", "", "", "PUBLISHED",
      "Storage", "256 GB", "", "29999", "25999", "7", "18", "5", "IN_STOCK",
      "galaxy-a35-256gb-1.jpg",
    ],
    [
      "nike-air-zoom-pegasus-41", "Nike Air Zoom Pegasus 41", "Nike", category,
      "Daily running shoe with a responsive foam midsole", "0.3",
      "shoes;running", "", "", "DRAFT", "", "", "", "8499", "7499", "14", "0",
      "3", "OUT_OF_STOCK", "pegasus-41-1.jpg",
    ],
  ];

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
  children,
}: {
  icon: typeof Clock;
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <Card className="border-border bg-card shadow-sm">
      <CardContent className="space-y-4 p-5">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Icon className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-foreground">{title}</h2>
            {description && (
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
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

export function ImportExportPage() {
  const activeStore = useDashboard((state) => state.activeStore);
  const [categories, setCategories] = useState<ProductCategoryOption[]>([]);
  const [jobs, setJobs] = useState<BulkImportJob[]>([]);
  const [loadingJobs, setLoadingJobs] = useState(true);
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [zipFile, setZipFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [openJob, setOpenJob] = useState<string | null>(null);
  const csvInput = useRef<HTMLInputElement | null>(null);
  const zipInput = useRef<HTMLInputElement | null>(null);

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

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-bold text-foreground">Import &amp; Export</h1>
        <p className="text-sm text-muted-foreground">
          Add many products from one CSV file and a ZIP of images. Export your
          catalog to CSV from the Products page.
        </p>
      </div>

      <div className="grid gap-5 xl:grid-cols-3">
        <div className="space-y-5 xl:col-span-2">
          <CardShell
            icon={UploadCloud}
            title="Bulk upload products"
            description="Follow these steps. The upload runs in the background, so you can close this page."
          >
            <ol className="space-y-2.5">
              {[
                "Download the sample CSV. Open it in Excel or Google Sheets.",
                "Fill one row for each variant. Use the same handle to group variants into one product.",
                "Save the file as CSV (UTF-8).",
                "Put the images in a folder and name them as in the images column. Select the images, then make a ZIP file.",
                "Upload the CSV and the ZIP below, then click Start bulk upload.",
                "Watch the status in the upload history. When it shows Completed, open the Products page.",
              ].map((step, index) => (
                <li key={step} className="flex gap-2.5">
                  <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-primary/10 text-[10px] font-bold text-primary">
                    {index + 1}
                  </span>
                  <span className="text-xs leading-relaxed text-foreground">
                    {step}
                  </span>
                </li>
              ))}
            </ol>

            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-muted/40 p-3">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-foreground">
                  Sample CSV
                </p>
                <p className="text-[11px] text-muted-foreground">
                  Two products. One has two variants. The other is a draft.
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
                className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90"
              >
                <Download className="h-3.5 w-3.5" /> Download sample CSV
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-dashed border-border bg-background p-3">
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
                  className="mt-2 block w-full text-[11px] text-muted-foreground file:mr-2 file:rounded-lg file:border-0 file:bg-primary/10 file:px-2.5 file:py-1.5 file:text-[11px] file:font-semibold file:text-primary hover:file:opacity-90"
                />
                <p className="mt-1.5 truncate text-[10px] text-muted-foreground">
                  {csvFile
                    ? `${csvFile.name} · ${formatBytes(csvFile.size)}`
                    : "Max 5 MB, up to 1000 rows."}
                </p>
              </div>

              <div className="rounded-xl border border-dashed border-border bg-background p-3">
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
                  className="mt-2 block w-full text-[11px] text-muted-foreground file:mr-2 file:rounded-lg file:border-0 file:bg-primary/10 file:px-2.5 file:py-1.5 file:text-[11px] file:font-semibold file:text-primary hover:file:opacity-90"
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
          </CardShell>

          <CardShell
            icon={ImageIcon}
            title="How to make the images ZIP"
            description="Images are matched by file name. The images column in the CSV lists them for each variant."
          >
            <ol className="space-y-2 text-xs leading-relaxed text-foreground">
              <li>
                1. Put all images in one folder on your computer. Folders inside
                the ZIP are allowed, but the file names must be unique.
              </li>
              <li>
                2. Name each image like{" "}
                <code className="rounded bg-muted px-1 py-0.5 text-[11px]">
                  galaxy-a35-128gb-1.jpg
                </code>
                . Use letters, numbers and hyphens. Spaces also work.
              </li>
              <li>
                3. Write those names in the images column of the variant, and
                separate them with commas. The first name is the cover image.
              </li>
              <li>
                4. Windows: select the images, right click, then{" "}
                <strong>Send to → Compressed (zipped) folder</strong>. Mac:
                select the images, right click, then{" "}
                <strong>Compress</strong>.
              </li>
              <li>
                5. Upload the ZIP with the CSV. Keep each image under 5 MB. JPEG,
                PNG and WEBP only.
              </li>
            </ol>

            <div className="rounded-xl border border-border bg-muted/40 p-3 text-[11px] leading-relaxed text-muted-foreground">
              Example ZIP contents: <br />
              <code className="text-foreground">
                galaxy-a35-128gb-1.jpg, galaxy-a35-128gb-2.jpg,
                galaxy-a35-256gb-1.jpg, pegasus-41-1.jpg
              </code>
            </div>
          </CardShell>
        </div>

        <div className="space-y-5">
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
            description="Export from the Products page. The CSV includes sales, stock and revenue."
          >
            <ul className="space-y-1.5 text-xs leading-relaxed text-foreground">
              <li>
                • No selection: exports every product in the active tab and
                filter.
              </li>
              <li>
                • With a selection: exports only the selected products.
              </li>
              <li>
                • Columns: price, compare price, discount, stock left, low stock
                level, units sold, revenue, status, images and SKU.
              </li>
            </ul>
            <div className="flex items-start gap-2 rounded-xl border border-border bg-muted/40 p-3 text-[11px] leading-relaxed text-muted-foreground">
              <Info className="mt-0.5 h-3.5 w-3.5 flex-shrink-0" />
              The file opens in Excel and Google Sheets. It uses UTF-8, so
              Indian rupee values and product names stay correct.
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
        title="CSV columns"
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
