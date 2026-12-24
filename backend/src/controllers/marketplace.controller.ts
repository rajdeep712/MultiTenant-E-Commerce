import { Request, Response } from "express";
import {
  getMarketplaceGroupsByIds,
  getMarketplaceHome,
  getMarketplaceProductBySlug,
  getMarketplaceProducts,
  getMarketplaceSearchSuggestions,
  getMarketplaceSellerStates,
  getMarketplaceTopProducts,
  getStorefrontBySlug,
  getStorefrontProduct,
  getStorefrontProductsByIds,
  getStorefrontStoreById,
  getStorefrontStoreBySlug,
  listStorefrontProducts,
  MARKETPLACE_SEARCH_SORTS,
  searchMarketplaceProducts,
  type MarketplaceSearchSort,
} from "../services/marketplace.service.js";
import {
  getMarketplaceCategoryNavigation,
  recordMarketplaceCategoryClick,
  type CategoryAudience,
} from "../services/categoryTaxonomy.service.js";
import { CATEGORY_LEAF_SLUG_SET } from "../config/categoryTaxonomy.js";
import { getProductSizeGuideBySlug } from "../services/sizeChart.service.js";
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

const parseSort = (value: unknown): MarketplaceSearchSort | undefined => {
  const text = first(value);
  return text &&
    MARKETPLACE_SEARCH_SORTS.includes(text as MarketplaceSearchSort)
    ? (text as MarketplaceSearchSort)
    : undefined;
};

const parseIds = (value: unknown): string[] => {
  const text = first(value);
  if (!text) return [];
  return [...new Set(text.split(",").map((id) => id.trim()).filter(Boolean))];
};

const parseBrands = (value: unknown): string[] => {
  const values = Array.isArray(value) ? value : [value];
  const brands = values.flatMap((item) =>
    typeof item === "string" ? item.split(",") : [],
  );
  return [...new Set(brands.map((brand) => brand.trim()).filter(Boolean))];
};

const resolveCategoryAudience = (req: Request): CategoryAudience =>
  req.user?.userId ? "authenticated" : "guest";

export const getPublicProductSizeGuideController = async (
  req: Request,
  res: Response,
) => {
  const slug = first(req.params.slug)?.trim();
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
  return res
    .status(200)
    .json(successResponse("Product size guide fetched.", data));
};

export const getMarketplaceCategoriesController = async (
  req: Request,
  res: Response,
) => {
  res.setHeader("Cache-Control", "private, no-store");
  const data = await getMarketplaceCategoryNavigation(
    resolveCategoryAudience(req),
  );
  return res
    .status(200)
    .json(successResponse("Marketplace categories fetched.", data));
};

export const trackMarketplaceCategoryClickController = async (
  req: Request,
  res: Response,
) => {
  const slug = first(req.params.slug)?.trim();
  if (!slug || !CATEGORY_LEAF_SLUG_SET.has(slug)) {
    return res
      .status(400)
      .json(
        errorResponse(
          "A valid leaf category slug is required.",
          "INVALID_CATEGORY",
          400,
        ),
      );
  }

  const data = await recordMarketplaceCategoryClick(
    slug,
    resolveCategoryAudience(req),
  );
  return res
    .status(200)
    .json(successResponse("Category click recorded.", data));
};

export const getMarketplaceProductsController = async (
  req: Request,
  res: Response,
) => {
  const data = await getMarketplaceProducts({
    cursor: first(req.query.cursor),
    limit: first(req.query.limit),
    category: first(req.query.category)?.trim(),
  });
  return res.status(200).json(successResponse("Products fetched.", data));
};

export const getMarketplaceGroupsBatchController = async (
  req: Request,
  res: Response,
) => {
  const ids = parseIds(req.query.ids);
  if (ids.length === 0 || ids.length > 50) {
    return res
      .status(400)
      .json(
        errorResponse(
          "Provide between 1 and 50 product group ids.",
          "INVALID_IDS",
          400,
        ),
      );
  }

  const storeId = first(req.query.storeId);
  const groups = await getMarketplaceGroupsByIds(ids);
  const data = storeId
    ? groups.filter((group) => group.store.id === storeId)
    : groups;

  return res
    .status(200)
    .json(successResponse("Products fetched.", { groups: data }));
};

export const getMarketplaceSearchSuggestController = async (
  req: Request,
  res: Response,
) => {
  const query = first(req.query.q)?.trim() ?? "";
  const data = await getMarketplaceSearchSuggestions(query, first(req.query.limit));
  return res
    .status(200)
    .json(successResponse("Search suggestions fetched.", data));
};

export const getMarketplaceSearchResultsController = async (
  req: Request,
  res: Response,
) => {
  const data = await searchMarketplaceProducts({
    q: first(req.query.q)?.trim() ?? "",
    exact: parseBool(req.query.exact),
    cursor: first(req.query.cursor),
    limit: first(req.query.limit),
    category: first(req.query.category) || undefined,
    brands: parseBrands(req.query.brands),
    minPrice: parseNumber(req.query.minPrice),
    maxPrice: parseNumber(req.query.maxPrice),
    rating: parseNumber(req.query.rating),
    sale: parseBool(req.query.sale),
    verified: parseBool(req.query.verified),
    sort: parseSort(req.query.sort),
  });
  return res.status(200).json(successResponse("Search results fetched.", data));
};

export const getMarketplaceHomeController = async (
  _req: Request,
  res: Response,
) => {
  const data = await getMarketplaceHome();
  return res
    .status(200)
    .json(successResponse("Marketplace home fetched.", data));
};

export const getMarketplaceTopProductsController = async (
  _req: Request,
  res: Response,
) => {
  const data = await getMarketplaceTopProducts();
  return res
    .status(200)
    .json(successResponse("Top products fetched.", data));
};

export const getMarketplaceSellerStatesController = async (
  _req: Request,
  res: Response,
) => {
  const data = await getMarketplaceSellerStates();
  return res
    .status(200)
    .json(successResponse("Seller states fetched.", data));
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

export const getStorefrontProductsBatchController = async (
  req: Request,
  res: Response,
) => {
  const slug = first(req.params.slug);
  const ids = parseIds(req.query.ids);

  if (!slug) {
    return res
      .status(400)
      .json(errorResponse("Store slug is required.", "INVALID_SLUG", 400));
  }
  if (ids.length === 0 || ids.length > 50) {
    return res
      .status(400)
      .json(
        errorResponse(
          "Provide between 1 and 50 product ids.",
          "INVALID_IDS",
          400,
        ),
      );
  }

  const store = await getStorefrontStoreBySlug(slug);
  if (!store) {
    return res
      .status(404)
      .json(errorResponse("Store not found.", "STORE_NOT_FOUND", 404));
  }

  const products = await getStorefrontProductsByIds(store.id, ids);
  return res
    .status(200)
    .json(successResponse("Store products fetched.", { store, products }));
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
      .json(
        errorResponse(
          "Store and product slug are required.",
          "INVALID_SLUG",
          400,
        ),
      );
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
