import { api } from "@/lib/api";

export type ProductExportParams = Record<
  string,
  string | number | undefined
>;

const fileNameFromDisposition = (value: unknown) => {
  if (typeof value !== "string") return null;
  const match = value.match(/filename="?([^";]+)"?/i);
  return match?.[1]?.trim() || null;
};

const defaultFileName = () =>
  `products-${new Date().toISOString().slice(0, 10)}.csv`;

/**
 * Download the products CSV. Sends the filters, or `ids` for a selection.
 * Returns the number of exported products. It returns 0 and downloads nothing
 * when there is nothing to export.
 */
export const downloadProductsCsv = async (params: ProductExportParams) => {
  const response = await api.get("/dashboard/products/export", {
    params,
    responseType: "blob",
  });

  const count = Number(response.headers["x-export-count"] ?? 0);
  if (count === 0) return 0;

  const fileName =
    fileNameFromDisposition(response.headers["content-disposition"]) ??
    defaultFileName();

  const url = URL.createObjectURL(response.data as Blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);

  return count;
};
