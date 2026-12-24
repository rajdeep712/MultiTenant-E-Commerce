import { Request, Response } from "express";
import {
  createSizeChart,
  deleteSizeChart,
  duplicateSizeChart,
  exportSizeChart,
  getSizeChartById,
  getSizeChartCatalogMetadata,
  importSizeChart,
  listAdminSizeCharts,
  updateSizeChart,
} from "../services/sizeChart.service.js";
import {
  sizeChartImportSchema,
  sizeChartInputSchema,
} from "../utils/sizeChartSchema.js";
import { errorResponse, successResponse } from "../utils/apiResponse.js";
import { formatZodErrors } from "../utils/formatZodErrors.js";

const validationError = (
  res: Response,
  errors: ReturnType<typeof formatZodErrors>,
) =>
  res
    .status(400)
    .json(errorResponse("Validation failed.", "VALIDATION_ERROR", 400, { errors }));

const queryString = (value: unknown) =>
  typeof value === "string" && value.trim() ? value.trim() : undefined;

export const adminListSizeChartsController = async (
  req: Request,
  res: Response,
) => {
  const scopeValue = queryString(req.query.scope);
  const scope =
    scopeValue === "platform" || scopeValue === "imported" ? scopeValue : "all";
  const statusValue = queryString(req.query.status);
  const status =
    statusValue === "ACTIVE" || statusValue === "ARCHIVED" ? statusValue : undefined;
  const data = await listAdminSizeCharts({
    scope,
    status,
    search: queryString(req.query.search),
    categorySlug: queryString(req.query.categorySlug),
  });
  return res.status(200).json(successResponse("Size charts fetched.", data));
};

export const adminGetSizeChartCatalogController = async (
  _req: Request,
  res: Response,
) => {
  return res
    .status(200)
    .json(successResponse("Size chart catalog fetched.", getSizeChartCatalogMetadata()));
};

export const adminGetSizeChartController = async (
  req: Request,
  res: Response,
) => {
  const chart = await getSizeChartById(String(req.params.id), "", { isAdmin: true });
  return res.status(200).json(successResponse("Size chart fetched.", { chart }));
};

export const adminCreateSizeChartController = async (
  req: Request,
  res: Response,
) => {
  const parsed = sizeChartInputSchema.safeParse(req.body);
  if (!parsed.success) {
    return validationError(res, formatZodErrors(parsed.error));
  }
  const chart = await createSizeChart(undefined, parsed.data, { isAdmin: true });
  return res
    .status(201)
    .json(successResponse("Size chart created.", { chart }));
};

export const adminUpdateSizeChartController = async (
  req: Request,
  res: Response,
) => {
  const parsed = sizeChartInputSchema.safeParse(req.body);
  if (!parsed.success) {
    return validationError(res, formatZodErrors(parsed.error));
  }
  const data = await updateSizeChart(String(req.params.id), "", parsed.data, {
    isAdmin: true,
  });
  return res.status(200).json(successResponse("Size chart updated.", data));
};

export const adminDeleteSizeChartController = async (
  req: Request,
  res: Response,
) => {
  const data = await deleteSizeChart(String(req.params.id), "", { isAdmin: true });
  return res.status(200).json(successResponse("Size chart deleted.", data));
};

export const adminDuplicateSizeChartController = async (
  req: Request,
  res: Response,
) => {
  const chart = await duplicateSizeChart(String(req.params.id), "", {
    isAdmin: true,
  });
  return res
    .status(201)
    .json(successResponse("Size chart duplicated.", { chart }));
};

export const adminExportSizeChartController = async (
  req: Request,
  res: Response,
) => {
  const exported = await exportSizeChart(String(req.params.id), "", {
    isAdmin: true,
  });
  return res.status(200).json(successResponse("Size chart exported.", exported));
};

export const adminImportSizeChartController = async (
  req: Request,
  res: Response,
) => {
  const parsed = sizeChartImportSchema.safeParse(req.body);
  if (!parsed.success) {
    return validationError(res, formatZodErrors(parsed.error));
  }
  const chart = await importSizeChart(undefined, parsed.data, { isAdmin: true });
  return res
    .status(201)
    .json(successResponse("Size chart imported.", { chart }));
};
