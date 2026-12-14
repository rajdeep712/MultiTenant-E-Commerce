import { Request, Response } from "express";
import {
  getMarketplaceHome,
  getMarketplaceProductBySlug,
  getMarketplaceProducts,
  getMarketplaceSearch,
  getStorefrontBySlug,
  getStorefrontProduct,
  getStorefrontStoreById,
  listStorefrontProducts,
  MARKETPLACE_SORTS,
  type MarketplaceSort,
} from "../services/marketplace.service.js";
import { errorResponse, successResponse } from "../utils/apiResponse.js";

const first = (value: unknown): string | undefined =>
  typeof value === "string" ? value : undefined;

const parseNumber = (value: unknown): number | undefined => {
  const text = first(value);
  if (text === undefined || text === "") return undefined;
  const parsed = Number(text);
  return Number.isFinite(parsed) ? parsed : undefined;
};

const parseBool = (value: unknown): boolean =>
  first(value) === "true" || first(value) === "1";

const parseSort = (value: unknown): MarketplaceSort | undefined => {
  const text = first(value);
  return text && MARKETPLACE_SORTS.includes(text as MarketplaceSort)
    ? (text as MarketplaceSort)
    : undefined;
};

export const getMarketplaceProductsController = async (
  req: Request,
  res: Response,
) => {
  const brandsRaw = first(req.query.brands);
  const data = await getMarketplaceProducts({
    cursor: first(req.query.cursor),
    limit: first(req.query.limit),
    category: first(req.query.category) || undefined,
    brands: brandsRaw
      ? brandsRaw
          .split(",")
          .map((brand) => brand.trim())
          .filter(Boolean)
      : undefined,
    minPrice: parseNumber(req.query.minPrice),
    maxPrice: parseNumber(req.query.maxPrice),
    rating: parseNumber(req.query.rating),
    sale: parseBool(req.query.sale),
    verified: parseBool(req.query.verified),
    sort: parseSort(req.query.sort),
  });
  return res.status(200).json(successResponse("Products fetched.", data));
};

export const getMarketplaceSearchController = async (
  req: Request,
  res: Response,
) => {
  const query = first(req.query.q)?.trim() ?? "";

  if (!query) {
    return res
      .status(400)
      .json(errorResponse("Search query is required.", "INVALID_QUERY", 400));
  }

  const data = await getMarketplaceSearch(query, first(req.query.limit));
  return res.status(200).json(successResponse("Search results fetched.", data));
};

export const getMarketplaceHomeController = async (
  _req: Request,
  res: Response,
) => {
  const data = await getMarketplaceHome();
  return res.status(200).json(successResponse("Marketplace home fetched.", data));
};

export const getMarketplaceProductController = async (
  req: Request,
  res: Response,
) => {
  const slug = first(req.params.slug);

  if (!slug) {
    return res
      .status(400)
      .json(errorResponse("Product slug is required.", "INVALID_SLUG", 400));
  }

  const data = await getMarketplaceProductBySlug(slug);

  if (!data) {
    return res
      .status(404)
      .json(errorResponse("Product not found.", "PRODUCT_NOT_FOUND", 404));
  }

  return res.status(200).json(successResponse("Product fetched.", data));
};

export const getMarketplaceStoreController = async (
  req: Request,
  res: Response,
) => {
  const slug = first(req.params.slug);

  if (!slug) {
    return res
      .status(400)
      .json(errorResponse("Store slug is required.", "INVALID_SLUG", 400));
  }

  const data = await getStorefrontBySlug(slug);

  if (!data) {
    return res
      .status(404)
      .json(errorResponse("Store not found.", "STORE_NOT_FOUND", 404));
  }

  return res.status(200).json(successResponse("Store fetched.", data));
};

export const getMarketplaceStoreByIdController = async (
  req: Request,
  res: Response,
) => {
  const storeId = first(req.params.storeId);

  if (!storeId) {
    return res
      .status(400)
      .json(errorResponse("Store id is required.", "INVALID_STORE_ID", 400));
  }

  const store = await getStorefrontStoreById(storeId);

  if (!store) {
    return res
      .status(404)
      .json(errorResponse("Store not found.", "STORE_NOT_FOUND", 404));
  }

  return res
    .status(200)
    .json(successResponse("Store fetched.", { store }));
};

export const getStorefrontProductsController = async (
  req: Request,
  res: Response,
) => {
  const slug = first(req.params.slug);

  if (!slug) {
    return res
      .status(400)
      .json(errorResponse("Store slug is required.", "INVALID_SLUG", 400));
  }

  const data = await listStorefrontProducts(slug);

  if (!data) {
    return res
      .status(404)
      .json(errorResponse("Store not found.", "STORE_NOT_FOUND", 404));
  }

  return res.status(200).json(successResponse("Store products fetched.", data));
};

export const getStorefrontProductController = async (
  req: Request,
  res: Response,
) => {
  const slug = first(req.params.slug);
  const productSlug = first(req.params.productSlug);

  if (!slug || !productSlug) {
    return res
      .status(400)
      .json(errorResponse("Store and product slug are required.", "INVALID_SLUG", 400));
  }

  const data = await getStorefrontProduct(slug, productSlug);

  if (!data) {
    return res
      .status(404)
      .json(errorResponse("Store not found.", "STORE_NOT_FOUND", 404));
  }

  if (!data.product) {
    return res
      .status(404)
      .json(errorResponse("Product not found.", "PRODUCT_NOT_FOUND", 404));
  }

  return res.status(200).json(successResponse("Product fetched.", data));
};
