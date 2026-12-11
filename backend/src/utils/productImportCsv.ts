import { AppError } from "./appError.js";
import { parseCsv } from "./csv.js";

export const MAX_IMPORT_ROWS = 1000;

export const IMPORT_COLUMNS = [
  "handle",
  "title",
  "brand",
  "category",
  "description",
  "shipping_weight",
  "tags",
  "seo_title",
  "seo_description",
  "manufacturer",
  "warranty",
  "status",
  "variant_type",
  "variant_value",
  "sku",
  "actual_price",
  "selling_price",
  "return_period_days",
  "quantity",
  "low_stock_threshold",
  "specifications",
  "variant_status",
  "images",
] as const;

/** Old or friendlier header names mapped to the parser keys. */
const COLUMN_ALIASES: Record<string, string> = {
  product_handle: "handle",
  product_title: "title",
  product_title_name: "title",
  name: "variant_value",
  category_path: "category",
  categories: "category",
  weight: "shipping_weight",
  shippingweight: "shipping_weight",
  seo_title_tag: "seo_title",
  seo_description_meta: "seo_description",
  variant_option: "variant_type",
  option_name: "variant_type",
  option_value: "variant_value",
  compare_at_price: "actual_price",
  mrp: "actual_price",
  price: "selling_price",
  return_days: "return_period_days",
  stock: "quantity",
  stock_left: "quantity",
  image: "images",
  image_files: "images",
  manufacturing_details: "manufacturer",
  warranty_details: "warranty",
  specs: "specifications",
  specification: "specifications",
};

const normaliseHeader = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");

const toNumber = (value: string) => {
  const cleaned = value.replace(/[₹,\s]/g, "");
  if (!cleaned) return NaN;
  return Number(cleaned);
};

const toInteger = (value: string, fallback: number) => {
  const parsed = toNumber(value);
  if (!Number.isFinite(parsed) || parsed < 0) return fallback;
  return Math.floor(parsed);
};

const splitList = (value: string) =>
  value
    .split(/[;,|]/)
    .map((part) => part.trim())
    .filter(Boolean);

// Extra details use one simple text pattern in a cell:
//   "Name: Value; Name: Value"
// Specifications also accept an optional section name:
//   "Section > Name: Value; Name: Value"
const splitPairs = (value: string) =>
  value
    .split(";")
    .map((part) => part.trim())
    .filter(Boolean);

const parseFlatPairs = (value: string): [string, string][] | null => {
  const pairs: [string, string][] = [];

  for (const part of splitPairs(value)) {
    const colon = part.indexOf(":");
    if (colon <= 0) return null;

    const key = part.slice(0, colon).trim();
    const item = part.slice(colon + 1).trim();
    if (!key) return null;
    if (item) pairs.push([key, item]);
  }

  return pairs;
};

const parseSpecifications = (
  value: string,
): Record<string, Record<string, string>> | null => {
  const pairs = parseFlatPairs(value);
  if (!pairs) return null;

  const sections: Record<string, Record<string, string>> = {};

  for (const [label, item] of pairs) {
    const arrow = label.indexOf(">");
    const section =
      (arrow >= 0 ? label.slice(0, arrow) : "General").trim() || "General";
    const key = (arrow >= 0 ? label.slice(arrow + 1) : label).trim();
    if (!key) return null;

    if (!sections[section]) sections[section] = {};
    sections[section][key] = item;
  }

  return sections;
};

const pairsToManufacturer = (pairs: [string, string][]) => {
  const manufacturer: Record<string, Record<string, string>> = {};
  pairs.forEach(([key, item], index) => {
    manufacturer[String(index)] = { [key]: item };
  });
  return manufacturer;
};

const normaliseStatus = (value: string) => {
  const status = value.trim().toUpperCase();
  if (status === "PUBLISHED" || status === "PUBLISH") return "PUBLISHED";
  return "DRAFT";
};

const normaliseVariantStatus = (value: string) => {
  const status = value.trim().toUpperCase().replace(/[\s-]+/g, "_");
  if (status === "OUT_OF_STOCK" || status === "OUTOFSTOCK") {
    return "OUT_OF_STOCK";
  }
  if (status === "LOW_STOCK" || status === "LOWSTOCK") return "LOW_STOCK";
  return "IN_STOCK";
};

export interface ImportVariantRow {
  rowNumber: number;
  variantType: string;
  variantValue: string;
  sku: string;
  actualPrice: number;
  sellingPrice: number;
  returnPeriodDays: 0 | 7 | 14;
  quantity: number;
  lowStockThreshold: number;
  variantStatus: "IN_STOCK" | "OUT_OF_STOCK" | "LOW_STOCK";
  specifications: Record<string, Record<string, string>>;
  images: string[];
}

export interface ImportGroup {
  handle: string;
  title: string;
  brand: string;
  category: string;
  description: string;
  shippingWeight: number;
  tags: string[];
  seoTitle: string;
  seoDescription: string;
  manufacturer: Record<string, Record<string, string>>;
  warranty: Record<string, string>;
  status: "DRAFT" | "PUBLISHED";
  firstRowNumber: number;
  variants: ImportVariantRow[];
}

export interface ParsedProductCsv {
  groups: ImportGroup[];
  totalRows: number;
}

const REQUIRED_COLUMNS = ["handle", "title", "brand", "category", "selling_price"];

export const parseProductCsv = (input: string): ParsedProductCsv => {
  const rows = parseCsv(input);

  if (rows.length < 2) {
    throw new AppError(
      "The CSV file needs a header row and at least one product row.",
      "CSV_EMPTY",
      400,
    );
  }

  const headerRow = rows[0].map((cell) => {
    const normalised = normaliseHeader(cell);
    return COLUMN_ALIASES[normalised] ?? normalised;
  });

  const missing = REQUIRED_COLUMNS.filter(
    (column) => !headerRow.includes(column),
  );
  if (missing.length > 0) {
    throw new AppError(
      `The CSV file is missing these columns: ${missing.join(", ")}.`,
      "CSV_MISSING_COLUMNS",
      400,
    );
  }

  const columnIndex = new Map<string, number>();
  headerRow.forEach((name, index) => {
    if (!columnIndex.has(name)) columnIndex.set(name, index);
  });

  const rowsData = rows.slice(1);
  if (rowsData.length > MAX_IMPORT_ROWS) {
    throw new AppError(
      `A single upload can have at most ${MAX_IMPORT_ROWS} rows. Split the file and upload it again.`,
      "CSV_TOO_MANY_ROWS",
      400,
    );
  }

  const get = (cells: string[], column: string) => {
    const index = columnIndex.get(column);
    if (index === undefined) return "";
    return (cells[index] ?? "").trim();
  };

  const groups = new Map<string, ImportGroup>();
  const problems: string[] = [];

  for (let i = 0; i < rowsData.length; i++) {
    const cells = rowsData[i];
    const rowNumber = i + 2;

    if (cells.every((cell) => cell.trim() === "")) continue;

    const handle = get(cells, "handle").toLowerCase();
    if (!handle) {
      problems.push(`Row ${rowNumber}: handle is empty.`);
      continue;
    }

    const sellingPrice = toNumber(get(cells, "selling_price"));
    if (!Number.isFinite(sellingPrice) || sellingPrice < 0) {
      problems.push(`Row ${rowNumber}: selling_price is not a number.`);
      continue;
    }

    const rawActualPrice = toNumber(get(cells, "actual_price"));
    const actualPrice =
      Number.isFinite(rawActualPrice) && rawActualPrice >= 0
        ? rawActualPrice
        : sellingPrice;

    const returnDays = toInteger(get(cells, "return_period_days"), 7);

    const manufacturerPairs = parseFlatPairs(get(cells, "manufacturer"));
    if (manufacturerPairs === null) {
      problems.push(
        `Row ${rowNumber}: manufacturer must look like "Name: Value; Name: Value".`,
      );
      continue;
    }

    const warrantyPairs = parseFlatPairs(get(cells, "warranty"));
    if (warrantyPairs === null) {
      problems.push(
        `Row ${rowNumber}: warranty must look like "Name: Value; Name: Value".`,
      );
      continue;
    }

    const specifications = parseSpecifications(get(cells, "specifications"));
    if (specifications === null) {
      problems.push(
        `Row ${rowNumber}: specifications must look like "Section > Name: Value; Name: Value".`,
      );
      continue;
    }

    const variant: ImportVariantRow = {
      rowNumber,
      variantType: get(cells, "variant_type"),
      variantValue: get(cells, "variant_value"),
      sku: get(cells, "sku"),
      actualPrice,
      sellingPrice,
      returnPeriodDays: returnDays === 0 || returnDays === 14 ? returnDays : 7,
      quantity: toInteger(get(cells, "quantity"), 0),
      lowStockThreshold: toInteger(get(cells, "low_stock_threshold"), 5),
      variantStatus: normaliseVariantStatus(get(cells, "variant_status")),
      specifications,
      images: splitList(get(cells, "images")),
    };

    const existing = groups.get(handle);
    const title = get(cells, "title");
    const brand = get(cells, "brand");
    const category = get(cells, "category");

    if (!existing) {
      groups.set(handle, {
        handle,
        title,
        brand,
        category,
        description: get(cells, "description"),
        shippingWeight: toNumber(get(cells, "shipping_weight")),
        tags: splitList(get(cells, "tags")),
        seoTitle: get(cells, "seo_title"),
        seoDescription: get(cells, "seo_description"),
        manufacturer: pairsToManufacturer(manufacturerPairs),
        warranty: Object.fromEntries(warrantyPairs),
        status: normaliseStatus(get(cells, "status")),
        firstRowNumber: rowNumber,
        variants: [variant],
      });
      continue;
    }

    if (!existing.title && title) existing.title = title;
    if (!existing.brand && brand) existing.brand = brand;
    if (!existing.category && category) existing.category = category;
    if (!existing.description) existing.description = get(cells, "description");
    if (!existing.seoTitle) existing.seoTitle = get(cells, "seo_title");
    if (!existing.seoDescription) {
      existing.seoDescription = get(cells, "seo_description");
    }
    if (Object.keys(existing.manufacturer).length === 0) {
      existing.manufacturer = pairsToManufacturer(manufacturerPairs);
    }
    if (Object.keys(existing.warranty).length === 0) {
      existing.warranty = Object.fromEntries(warrantyPairs);
    }
    if (!Number.isFinite(existing.shippingWeight)) {
      existing.shippingWeight = toNumber(get(cells, "shipping_weight"));
    }
    if (existing.tags.length === 0) existing.tags = splitList(get(cells, "tags"));

    existing.variants.push(variant);
  }

  if (problems.length > 0) {
    const preview = problems.slice(0, 5).join(" ");
    const rest = problems.length > 5 ? ` (+${problems.length - 5} more)` : "";
    throw new AppError(
      `Fix these rows and upload again: ${preview}${rest}`,
      "CSV_INVALID_ROWS",
      400,
    );
  }

  const result = [...groups.values()];

  if (result.length === 0) {
    throw new AppError(
      "The CSV file has no product rows.",
      "CSV_EMPTY",
      400,
    );
  }

  const incomplete = result.filter(
    (group) => !group.title || !group.brand || !group.category,
  );
  if (incomplete.length > 0) {
    const preview = incomplete
      .slice(0, 5)
      .map((group) => `${group.handle} (row ${group.firstRowNumber})`)
      .join(", ");
    throw new AppError(
      `Title, brand and category are required for each product: ${preview}.`,
      "CSV_MISSING_FIELDS",
      400,
    );
  }

  return { groups: result, totalRows: rowsData.length };
};
