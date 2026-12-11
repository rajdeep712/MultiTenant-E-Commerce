import { Request, Response } from "express";
import {
  bulkArchiveSchema,
  bulkCategorySchema,
  bulkDeleteSchema,
  bulkStatusSchema,
  createProductSchema,
  updateVariantSchema,
} from "../utils/productSchema.js";
import {
  archiveProductVariants,
  createProduct,
  deleteProductVariants,
  getGroupDetail,
  getProductOptions,
  getProducts,
  getVariantDetail,
  updateProductVariantsCategory,
  updateProductVariantsStatus,
  updateVariant,
  type ProductListStatus,
} from "../services/product.service.js";
import { exportProductsCsv } from "../services/productExport.service.js";
import { errorResponse, successResponse } from "../utils/apiResponse.js";
import { formatZodErrors } from "../utils/formatZodErrors.js";

const PRODUCT_STATUSES: ProductListStatus[] = [
  "PUBLISHED",
  "DRAFT",
  "OUT_OF_STOCK",
  "ARCHIVED",
];

const noStore = (res: Response) =>
  res
    .status(403)
    .json(errorResponse("No store found.", "STORE_NOT_FOUND", 403));

const validationError = (
  res: Response,
  errors: ReturnType<typeof formatZodErrors>,
) =>
  res
    .status(400)
    .json(errorResponse("Validation failed.", "VALIDATION_ERROR", 400, { errors }));

export const getProductsController = async (req: Request, res: Response) => {
  const store = req.store;
  if (!store) return noStore(res);

  const page = Math.max(Number(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 50);
  const search =
    typeof req.query.search === "string"
      ? req.query.search.trim().slice(0, 120)
      : "";
  const statusValue =
    typeof req.query.status === "string"
      ? req.query.status.toUpperCase()
      : "";
  const status = PRODUCT_STATUSES.includes(statusValue as ProductListStatus)
    ? (statusValue as ProductListStatus)
    : undefined;
  const categoryId =
    typeof req.query.categoryId === "string" && req.query.categoryId
      ? req.query.categoryId
      : undefined;
  const brand =
    typeof req.query.brand === "string" && req.query.brand
      ? req.query.brand
      : undefined;
  const minPrice = Number(req.query.minPrice);
  const maxPrice = Number(req.query.maxPrice);

  const data = await getProducts(store.id, {
    page,
    limit,
    status,
    search: search || undefined,
    categoryId,
    brand,
    minPrice:
      req.query.minPrice !== undefined && Number.isFinite(minPrice)
        ? minPrice
        : undefined,
    maxPrice:
      req.query.maxPrice !== undefined && Number.isFinite(maxPrice)
        ? maxPrice
        : undefined,
  });

  return res.status(200).json(successResponse("Products fetched.", data));
};

export const exportProductsController = async (
  req: Request,
  res: Response,
) => {
  const store = req.store;
  if (!store) return noStore(res);

  const statusValue =
    typeof req.query.status === "string"
      ? req.query.status.toUpperCase()
      : "";
  const status = PRODUCT_STATUSES.includes(statusValue as ProductListStatus)
    ? (statusValue as ProductListStatus)
    : undefined;

  const ids =
    typeof req.query.ids === "string"
      ? req.query.ids
          .split(",")
          .map((id) => id.trim())
          .filter(Boolean)
          .slice(0, 500)
      : undefined;

  const search =
    typeof req.query.search === "string"
      ? req.query.search.trim().slice(0, 120)
      : "";
  const minPrice = Number(req.query.minPrice);
  const maxPrice = Number(req.query.maxPrice);

  const { csv, count } = await exportProductsCsv(store.id, {
    status,
    ids,
    search: search || undefined,
    categoryId:
      typeof req.query.categoryId === "string" && req.query.categoryId
        ? req.query.categoryId
        : undefined,
    brand:
      typeof req.query.brand === "string" && req.query.brand
        ? req.query.brand
        : undefined,
    minPrice:
      req.query.minPrice !== undefined && Number.isFinite(minPrice)
        ? minPrice
        : undefined,
    maxPrice:
      req.query.maxPrice !== undefined && Number.isFinite(maxPrice)
        ? maxPrice
        : undefined,
  });

  const date = new Date().toISOString().slice(0, 10);

  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="products-${date}.csv"`,
  );
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Access-Control-Expose-Headers", "X-Export-Count");
  res.setHeader("X-Export-Count", String(count));

  return res.status(200).send(csv);
};

export const getProductOptionsController = async (
  req: Request,
  res: Response,
) => {
  const store = req.store;
  if (!store) return noStore(res);

  const data = await getProductOptions(store.id);
  return res.status(200).json(successResponse("Product options fetched.", data));
};

export const archiveProductsController = async (
  req: Request,
  res: Response,
) => {
  const store = req.store;
  if (!store) return noStore(res);

  const parsed = bulkArchiveSchema.safeParse(req.body);
  if (!parsed.success) {
    return validationError(res, formatZodErrors(parsed.error));
  }

  const data = await archiveProductVariants(
    store.id,
    parsed.data.ids,
    parsed.data.archived,
  );
  return res
    .status(200)
    .json(successResponse("Products updated.", data));
};

export const updateProductsStatusController = async (
  req: Request,
  res: Response,
) => {
  const store = req.store;
  if (!store) return noStore(res);

  const parsed = bulkStatusSchema.safeParse(req.body);
  if (!parsed.success) {
    return validationError(res, formatZodErrors(parsed.error));
  }

  const data = await updateProductVariantsStatus(
    store.id,
    parsed.data.ids,
    parsed.data.status,
  );
  return res
    .status(200)
    .json(successResponse("Product statuses updated.", data));
};

export const updateProductsCategoryController = async (
  req: Request,
  res: Response,
) => {
  const store = req.store;
  if (!store) return noStore(res);

  const parsed = bulkCategorySchema.safeParse(req.body);
  if (!parsed.success) {
    return validationError(res, formatZodErrors(parsed.error));
  }

  const data = await updateProductVariantsCategory(
    store.id,
    parsed.data.ids,
    parsed.data.categoryId,
  );
  return res
    .status(200)
    .json(successResponse("Product categories updated.", data));
};

export const deleteProductsController = async (
  req: Request,
  res: Response,
) => {
  const store = req.store;
  if (!store) return noStore(res);

  const parsed = bulkDeleteSchema.safeParse(req.body);
  if (!parsed.success) {
    return validationError(res, formatZodErrors(parsed.error));
  }

  const data = await deleteProductVariants(store.id, parsed.data.ids);
  return res
    .status(200)
    .json(successResponse("Products deleted.", data));
};

export const createProductController = async (req: Request, res: Response) => {
  const userId = req.user?.userId;
  const store = req.store;

  if (!userId) {
    return res
      .status(401)
      .json(errorResponse("Unauthorized.", "UNAUTHORIZED", 401));
  }

  if (!store) {
    return res
      .status(403)
      .json(errorResponse("No store found.", "STORE_NOT_FOUND", 403));
  }

  // Parse productData from multipart form
  let productData: Record<string, unknown>;
  try {
    productData = JSON.parse(req.body.productData);
  } catch {
    return res
      .status(400)
      .json(
        errorResponse(
          "Invalid product data JSON.",
          "INVALID_JSON",
          400,
        ),
      );
  }

  // Zod validation
  const parsed = createProductSchema.safeParse(productData);
  if (!parsed.success) {
    return res.status(400).json(
      errorResponse("Validation failed.", "VALIDATION_ERROR", 400, {
        errors: formatZodErrors(parsed.error),
      }),
    );
  }

  // Organise files by variant index from field names (images_0, images_1, ...)
  const files = req.files as Express.Multer.File[] | undefined;
  const variants = parsed.data.hasVariants
    ? parsed.data.variants || []
    : parsed.data.singleVariant
      ? [parsed.data.singleVariant]
      : [];

  const filesByVariant: Express.Multer.File[][] = variants.map(() => []);

  if (files) {
    for (const file of files) {
      // fieldname format: images_{variantIndex}
      const match = file.fieldname.match(/^images_(\d+)$/);
      if (match) {
        const vi = parseInt(match[1], 10);
        if (vi >= 0 && vi < filesByVariant.length) {
          filesByVariant[vi].push(file);
        }
      }
    }
  }

  const result = await createProduct(store.id, parsed.data, filesByVariant);
  return res.status(result.statusCode).json(result);
};

export const getVariantDetailController = async (
  req: Request,
  res: Response,
) => {
  const store = req.store;
  if (!store) return noStore(res);

  const data = await getVariantDetail(store.id, String(req.params.id));
  return res.status(200).json(successResponse("Product fetched.", data));
};

export const getGroupDetailController = async (
  req: Request,
  res: Response,
) => {
  const store = req.store;
  if (!store) return noStore(res);

  const data = await getGroupDetail(store.id, String(req.params.id));
  return res.status(200).json(successResponse("Product group fetched.", data));
};

export const updateVariantController = async (
  req: Request,
  res: Response,
) => {
  const store = req.store;
  if (!store) return noStore(res);

  let productData: Record<string, unknown>;
  try {
    productData = JSON.parse(req.body.productData);
  } catch {
    return res
      .status(400)
      .json(errorResponse("Invalid product data JSON.", "INVALID_JSON", 400));
  }

  const parsed = updateVariantSchema.safeParse(productData);
  if (!parsed.success) {
    return validationError(res, formatZodErrors(parsed.error));
  }

  const files = (req.files as Express.Multer.File[] | undefined) ?? [];
  const result = await updateVariant(
    store.id,
    String(req.params.id),
    parsed.data,
    files,
  );
  return res.status(result.statusCode).json(result);
};
