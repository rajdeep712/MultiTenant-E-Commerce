import { getBrandOverview, getCategoryOverview, getInventoryPage, updateVariantInventory, } from "../services/catalog.service.js";
import { updateInventorySchema } from "../utils/productSchema.js";
import { errorResponse, successResponse } from "../utils/apiResponse.js";
import { formatZodErrors } from "../utils/formatZodErrors.js";
const CATEGORY_SORTS = ["products", "name", "stock", "sales"];
const BRAND_SORTS = ["products", "name", "stock", "sales"];
const INVENTORY_SORTS = [
    "updated",
    "stock",
    "stock_desc",
    "name",
    "sales",
];
const INVENTORY_STOCK_FILTERS = ["all", "in", "low", "out"];
const noStore = (res) => res
    .status(403)
    .json(errorResponse("No store found.", "STORE_NOT_FOUND", 403));
const readText = (value, max = 120) => typeof value === "string" ? value.trim().slice(0, max) : "";
export const getCategoriesController = async (req, res) => {
    const store = req.store;
    if (!store)
        return noStore(res);
    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 50);
    const sortValue = readText(req.query.sort);
    const data = await getCategoryOverview(store.id, {
        page,
        limit,
        search: readText(req.query.search) || undefined,
        sort: CATEGORY_SORTS.includes(sortValue) ? sortValue : "products",
    });
    return res.status(200).json(successResponse("Categories fetched.", data));
};
export const getBrandsController = async (req, res) => {
    const store = req.store;
    if (!store)
        return noStore(res);
    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 50);
    const sortValue = readText(req.query.sort);
    const data = await getBrandOverview(store.id, {
        page,
        limit,
        search: readText(req.query.search) || undefined,
        sort: BRAND_SORTS.includes(sortValue) ? sortValue : "products",
    });
    return res.status(200).json(successResponse("Brands fetched.", data));
};
export const getInventoryController = async (req, res) => {
    const store = req.store;
    if (!store)
        return noStore(res);
    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 50);
    const sortValue = readText(req.query.sort);
    const stockValue = readText(req.query.stock);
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
export const updateInventoryController = async (req, res) => {
    const store = req.store;
    if (!store)
        return noStore(res);
    const parsed = updateInventorySchema.safeParse(req.body);
    if (!parsed.success) {
        return res.status(400).json(errorResponse("Validation failed.", "VALIDATION_ERROR", 400, {
            errors: formatZodErrors(parsed.error),
        }));
    }
    const data = await updateVariantInventory(store.id, String(req.params.id), parsed.data);
    return res.status(200).json(successResponse("Inventory updated.", data));
};
