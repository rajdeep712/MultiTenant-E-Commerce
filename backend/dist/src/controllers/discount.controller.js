import { getDiscounts, updateVariantDiscount, } from "../services/discount.service.js";
import { updateVariantDiscountSchema } from "../utils/productSchema.js";
import { errorResponse, successResponse } from "../utils/apiResponse.js";
import { formatZodErrors } from "../utils/formatZodErrors.js";
const noStore = (res) => res
    .status(403)
    .json(errorResponse("No store found.", "STORE_NOT_FOUND", 403));
const readText = (value, max = 120) => typeof value === "string" ? value.trim().slice(0, max) : "";
const validationError = (res, errors) => res
    .status(400)
    .json(errorResponse("Validation failed.", "VALIDATION_ERROR", 400, { errors }));
export const getDiscountsController = async (req, res) => {
    const store = req.store;
    if (!store)
        return noStore(res);
    const page = Math.max(Math.floor(Number(req.query.page)) || 1, 1);
    const limit = Math.min(Math.max(Math.floor(Number(req.query.limit)) || 10, 1), 50);
    const data = await getDiscounts(store.id, {
        page,
        limit,
        search: readText(req.query.search) || undefined,
    });
    return res.status(200).json(successResponse("Discounts fetched.", data));
};
export const updateVariantDiscountController = async (req, res) => {
    const store = req.store;
    if (!store)
        return noStore(res);
    const parsed = updateVariantDiscountSchema.safeParse(req.body);
    if (!parsed.success) {
        return validationError(res, formatZodErrors(parsed.error));
    }
    const data = await updateVariantDiscount(store.id, String(req.params.variantId), parsed.data);
    return res.status(200).json(successResponse("Discount updated.", data));
};
