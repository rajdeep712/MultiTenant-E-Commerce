import { Request, Response } from "express";
import {
  createSizeChart,
  deleteSizeChart,
  duplicateSizeChart,
  exportSizeChart,
  getProductSizeGuideBySlug,
  getSizeChartById,
  getSizeChartCatalogMetadata,
  getSizeChartContext,
  importSizeChart,
  listSizeCharts,
  updateSizeChart,
} from "../services/sizeChart.service.js";
import {
  sizeChartImportSchema,
  sizeChartInputSchema,
} from "../utils/sizeChartSchema.js";
import { errorResponse, successResponse } from "../utils/apiResponse.js";
import { formatZodErrors } from "../utils/formatZodErrors.js";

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

const queryString = (value: unknown) =>
  typeof value === "string" && value.trim() ? value.trim() : undefined;

const queryPositiveInt = (value: unknown, fallback: number) => {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
};

export const getSizeChartCatalogController = async (
  _req: Request,
  res: Response,
) => {
  return res
    .status(200)
    .json(successResponse("Size chart catalog fetched.", getSizeChartCatalogMetadata()));
};

export const getSizeChartContextController = async (
  req: Request,
  res: Response,
) => {
  const store = req.store;
  if (!store) return noStore(res);

  const data = await getSizeChartContext(store.id, {
    categoryId: queryString(req.query.categoryId),
    categorySlug: queryString(req.query.categorySlug),
    subtype: queryString(req.query.subtype),
    brand: queryString(req.query.brand),
    market: queryString(req.query.market),
    fit: queryString(req.query.fit),
  });
  return res.status(200).json(successResponse("Size chart context fetched.", data));
};

export const listSizeChartsController = async (
  req: Request,
  res: Response,
) => {
  const store = req.store;
  if (!store) return noStore(res);

  const scopeValue = queryString(req.query.scope);
  const scope =
    scopeValue === "mine" || scopeValue === "platform" ? scopeValue : "all";
  const statusValue = queryString(req.query.status);
  const status =
    statusValue === "ACTIVE" || statusValue === "ARCHIVED" ? statusValue : undefined;

  const data = await listSizeCharts(store.id, {
    scope,
    search: queryString(req.query.search),
    categorySlug: queryString(req.query.categorySlug),
    status,
    page: queryPositiveInt(req.query.page, 1),
    limit: queryPositiveInt(req.query.limit, 24),
  });
  return res.status(200).json(successResponse("Size charts fetched.", data));
};

export const createSizeChartController = async (
  req: Request,
  res: Response,
) => {
  const store = req.store;
  if (!store) return noStore(res);

  const parsed = sizeChartInputSchema.safeParse(req.body);
  if (!parsed.success) {
    return validationError(res, formatZodErrors(parsed.error));
  }
  const chart = await createSizeChart(store.id, parsed.data);
  return res
    .status(201)
    .json(successResponse("Size chart created.", { chart }));
};

export const getSizeChartController = async (
  req: Request,
  res: Response,
) => {
  const store = req.store;
  if (!store) return noStore(res);

  const chart = await getSizeChartById(String(req.params.id), store.id);
  return res.status(200).json(successResponse("Size chart fetched.", { chart }));
};

export const updateSizeChartController = async (
  req: Request,
  res: Response,
) => {
  const store = req.store;
  if (!store) return noStore(res);

  const parsed = sizeChartInputSchema.safeParse(req.body);
  if (!parsed.success) {
    return validationError(res, formatZodErrors(parsed.error));
  }
  const data = await updateSizeChart(String(req.params.id), store.id, parsed.data);
  return res.status(200).json(successResponse("Size chart updated.", data));
};

export const deleteSizeChartController = async (
  req: Request,
  res: Response,
) => {
  const store = req.store;
  if (!store) return noStore(res);

  const data = await deleteSizeChart(String(req.params.id), store.id);
  return res.status(200).json(successResponse("Size chart deleted.", data));
};

export const duplicateSizeChartController = async (
  req: Request,
  res: Response,
) => {
  const store = req.store;
  if (!store) return noStore(res);

  const chart = await duplicateSizeChart(String(req.params.id), store.id);
  return res
    .status(201)
    .json(successResponse("Size chart duplicated.", { chart }));
};

export const exportSizeChartController = async (
  req: Request,
  res: Response,
) => {
  const store = req.store;
  if (!store) return noStore(res);

  const exported = await exportSizeChart(String(req.params.id), store.id);
  return res.status(200).json(successResponse("Size chart exported.", exported));
};

export const importSizeChartController = async (
  req: Request,
  res: Response,
) => {
  const store = req.store;
  if (!store) return noStore(res);

  const parsed = sizeChartImportSchema.safeParse(req.body);
  if (!parsed.success) {
    return validationError(res, formatZodErrors(parsed.error));
  }
  const chart = await importSizeChart(store.id, parsed.data);
  return res
    .status(201)
    .json(successResponse("Size chart imported as an unverified custom chart.", { chart }));
};

export const getPublicProductSizeGuideController = async (
  req: Request,
  res: Response,
) => {
  const slug = queryString(req.params.slug);
  if (!slug) {
    return res
      .status(400)
      .json(errorResponse("Product slug is required.", "INVALID_SLUG", 400));
  }
  res.setHeader("Cache-Control", "private, no-store");
  const data = await getProductSizeGuideBySlug(slug);
  if (!data) {
    return res
      .status(404)
      .json(
        errorResponse(
          "No size guide is available for this product.",
          "SIZE_GUIDE_NOT_FOUND",
          404,
        ),
      );
  }
  return res.status(200).json(successResponse("Product size guide fetched.", data));
};
