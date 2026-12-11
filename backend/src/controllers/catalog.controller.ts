import { Request, Response } from "express";
import {
  getBrandOverview,
  getCategoryOverview,
  getInventoryPage,
  updateVariantInventory,
  type BrandSort,
  type CategorySort,
  type InventorySort,
  type InventoryStockFilter,
} from "../services/catalog.service.js";
import { updateInventorySchema } from "../utils/productSchema.js";
import { errorResponse, successResponse } from "../utils/apiResponse.js";
import { formatZodErrors } from "../utils/formatZodErrors.js";

const CATEGORY_SORTS: CategorySort[] = ["products", "name", "stock", "sales"];
const BRAND_SORTS: BrandSort[] = ["products", "name", "stock", "sales"];
const INVENTORY_SORTS: InventorySort[] = [
  "updated",
  "stock",
  "stock_desc",
  "name",
  "sales",
];
const INVENTORY_STOCK_FILTERS: InventoryStockFilter[] = ["all", "in", "low", "out"];

const noStore = (res: Response) =>
  res
    .status(403)
    .json(errorResponse("No store found.", "STORE_NOT_FOUND", 403));

const readText = (value: unknown, max = 120) =>
  typeof value === "string" ? value.trim().slice(0, max) : "";

export const getCategoriesController = async (req: Request, res: Response) => {
  const store = req.store;
  if (!store) return noStore(res);

  const page = Math.max(Number(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 50);
  const sortValue = readText(req.query.sort) as CategorySort;

  const data = await getCategoryOverview(store.id, {
    page,
    limit,
    search: readText(req.query.search) || undefined,
    sort: CATEGORY_SORTS.includes(sortValue) ? sortValue : "products",
  });

  return res.status(200).json(successResponse("Categories fetched.", data));
};

export const getBrandsController = async (req: Request, res: Response) => {
  const store = req.store;
  if (!store) return noStore(res);

  const page = Math.max(Number(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 50);
  const sortValue = readText(req.query.sort) as BrandSort;

  const data = await getBrandOverview(store.id, {
    page,
    limit,
    search: readText(req.query.search) || undefined,
    sort: BRAND_SORTS.includes(sortValue) ? sortValue : "products",
  });

  return res.status(200).json(successResponse("Brands fetched.", data));
};

export const getInventoryController = async (req: Request, res: Response) => {
  const store = req.store;
  if (!store) return noStore(res);

  const page = Math.max(Number(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 50);
  const sortValue = readText(req.query.sort) as InventorySort;
  const stockValue = readText(req.query.stock) as InventoryStockFilter;

  const data = await getInventoryPage(store.id, {
    page,
    limit,
    search: readText(req.query.search) || undefined,
    stock: INVENTORY_STOCK_FILTERS.includes(stockValue) ? stockValue : "all",
    categoryId: readText(req.query.categoryId) || undefined,
    brand: readText(req.query.brand) || undefined,
    sort: INVENTORY_SORTS.includes(sortValue) ? sortValue : "updated",
  });

  return res.status(200).json(successResponse("Inventory fetched.", data));
};

export const updateInventoryController = async (
  req: Request,
  res: Response,
) => {
  const store = req.store;
  if (!store) return noStore(res);

  const parsed = updateInventorySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json(
      errorResponse("Validation failed.", "VALIDATION_ERROR", 400, {
        errors: formatZodErrors(parsed.error),
      }),
    );
  }

  const data = await updateVariantInventory(
    store.id,
    String(req.params.id),
    parsed.data,
  );
  return res.status(200).json(successResponse("Inventory updated.", data));
};
