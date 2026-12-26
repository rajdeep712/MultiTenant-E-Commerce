import { Request, Response } from "express";
import {
  getDashboardStats,
  getRevenueTrend,
  getOrdersWeek,
  getRecentOrders,
  getStoreHealth,
  getActivity,
  getUserStores,
  getOrders,
  getOrderMetrics,
  getOrderCounts,
  getOrderDetail,
  confirmOrder,
  cancelOrder,
  undoOrder,
  shipOrder,
  deliverOrder,
  getCustomers,
  getCustomerDetail,
  getCustomerMetrics,
  getAnalyticsOverview,
  getAnalyticsRevenueTrend,
  getAnalyticsTraffic,
  getAnalyticsVisitors,
  getAnalyticsTrafficSources,
  getAnalyticsStorefront,
  getAnalyticsDailyStats,
  getAnalyticsBreakdown,
  getAnalyticsTopProducts,
  getAnalyticsProductSummary,
  getAnalyticsProductClicksViews,
  getAnalyticsWeekday,
  getAnalyticsOrderValue,
  getAnalyticsCustomerGrowth,
  getAnalyticsCustomerSummary,
  getAnalyticsTopCustomers,
  getAnalyticsSalesSummary,
  getAnalyticsSalesHours,
  getAnalyticsRefunds,
  OrderActionError,
} from "../services/dashboard.service.js";
import { getAnalyticsWindow } from "../services/analytics-window.service.js";
import {
  getCartWishlistCustomerItems,
  getCartWishlistCustomers,
  getCartWishlistProducts,
  getCartWishlistSummary,
  type EngagementChannelFilter,
  type EngagementCustomerSort,
  type EngagementProductSort,
} from "../services/cartWishlistAnalytics.service.js";
import {
  getOrderAcceptanceCustomers,
  getOrderAcceptanceSummary,
  type OrderRetentionSort,
  type OrderRetentionStatusFilter,
} from "../services/orderAcceptanceAnalytics.service.js";
import {
  getSettlementDetail,
  getSettlements,
} from "../services/settlement.service.js";
import {
  getNotifications,
  markAllNotificationsSeen,
  markNotificationSeen,
} from "../services/notification.service.js";
import { getReturns } from "../services/return.service.js";
import {
  searchDashboard,
  searchDashboardEntities,
  searchDashboardPages,
} from "../services/dashboardSearch.service.js";
import { AppError } from "../utils/appError.js";
import { errorResponse, successResponse } from "../utils/apiResponse.js";

const storeIdOf = (req: Request): string | null => req.store?.id ?? null;

const ORDER_STATUSES = [
  "PENDING",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
  "RETURNED",
] as const;

const noStoreResponse = (res: Response) =>
  res
    .status(403)
    .json(errorResponse("No store found.", "STORE_NOT_FOUND", 403));

const handleOrderActionError = (res: Response, error: unknown) => {
  if (error instanceof OrderActionError) {
    return res
      .status(error.statusCode)
      .json(errorResponse(error.message, error.code, error.statusCode));
  }
  if (error instanceof AppError) {
    return res
      .status(error.statusCode)
      .json(errorResponse(error.message, error.errorCode, error.statusCode));
  }
  throw error;
};

export const getStoresController = async (req: Request, res: Response) => {
  const userId = req.user?.userId;
  if (!userId) {
    return res
      .status(401)
      .json(errorResponse("Unauthorized.", "UNAUTHORIZED", 401));
  }

  const data = await getUserStores(userId);
  return res.status(200).json(successResponse("Stores fetched.", data));
};

export const getStatsController = async (req: Request, res: Response) => {
  const storeId = storeIdOf(req);
  if (!storeId) {
    return res
      .status(403)
      .json(errorResponse("No store found.", "STORE_NOT_FOUND", 403));
  }

  const data = await getDashboardStats(storeId);
  return res.status(200).json(successResponse("Stats fetched.", data));
};

export const getRevenueTrendController = async (
  req: Request,
  res: Response,
) => {
  const storeId = storeIdOf(req);
  if (!storeId) {
    return res
      .status(403)
      .json(errorResponse("No store found.", "STORE_NOT_FOUND", 403));
  }

  const data = await getRevenueTrend(storeId);
  return res.status(200).json(successResponse("Revenue trend fetched.", data));
};

export const getOrdersWeekController = async (req: Request, res: Response) => {
  const storeId = storeIdOf(req);
  if (!storeId) {
    return res
      .status(403)
      .json(errorResponse("No store found.", "STORE_NOT_FOUND", 403));
  }

  const data = await getOrdersWeek(storeId);
  return res.status(200).json(successResponse("Weekly orders fetched.", data));
};

export const getRecentOrdersController = async (
  req: Request,
  res: Response,
) => {
  const storeId = storeIdOf(req);
  if (!storeId) {
    return res
      .status(403)
      .json(errorResponse("No store found.", "STORE_NOT_FOUND", 403));
  }

  const limit = Math.min(Math.max(Number(req.query.limit) || 5, 1), 20);
  const data = await getRecentOrders(storeId, limit);
  return res.status(200).json(successResponse("Recent orders fetched.", data));
};

export const getStoreHealthController = async (req: Request, res: Response) => {
  const storeId = storeIdOf(req);
  if (!storeId) {
    return res
      .status(403)
      .json(errorResponse("No store found.", "STORE_NOT_FOUND", 403));
  }

  const data = await getStoreHealth(storeId);
  return res.status(200).json(successResponse("Store health fetched.", data));
};

export const getActivityController = async (req: Request, res: Response) => {
  const storeId = storeIdOf(req);
  if (!storeId) {
    return res
      .status(403)
      .json(errorResponse("No store found.", "STORE_NOT_FOUND", 403));
  }

  const limit = Math.min(Math.max(Number(req.query.limit) || 6, 1), 20);
  const data = await getActivity(storeId, limit);
  return res.status(200).json(successResponse("Activity fetched.", data));
};

export const getOrdersController = async (req: Request, res: Response) => {
  const storeId = storeIdOf(req);
  if (!storeId) {
    return res
      .status(403)
      .json(errorResponse("No store found.", "STORE_NOT_FOUND", 403));
  }

  const page = Math.max(Number(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(req.query.limit) || 10, 10), 20);

  const statusParam =
    typeof req.query.status === "string" ? req.query.status.toUpperCase() : "";
  const status = (ORDER_STATUSES as readonly string[]).includes(statusParam)
    ? statusParam
    : undefined;

  const customerId =
    typeof req.query.customerId === "string" && req.query.customerId
      ? req.query.customerId
      : undefined;

  const data = await getOrders(storeId, { page, limit, status, customerId });
  return res.status(200).json(successResponse("Orders fetched.", data));
};

export const getOrderMetricsController = async (
  req: Request,
  res: Response,
) => {
  const storeId = storeIdOf(req);
  if (!storeId) {
    return res
      .status(403)
      .json(errorResponse("No store found.", "STORE_NOT_FOUND", 403));
  }

  const data = await getOrderMetrics(storeId);
  return res.status(200).json(successResponse("Order metrics fetched.", data));
};

export const getOrderCountsController = async (
  req: Request,
  res: Response,
) => {
  const storeId = storeIdOf(req);
  if (!storeId) return noStoreResponse(res);

  const data = await getOrderCounts(storeId);
  return res.status(200).json(successResponse("Order counts fetched.", data));
};

export const getOrderDetailController = async (
  req: Request,
  res: Response,
) => {
  const storeId = storeIdOf(req);
  if (!storeId) return noStoreResponse(res);

  const orderNumber = String(req.params.orderNumber);
  try {
    const data = await getOrderDetail(storeId, orderNumber);
    return res.status(200).json(successResponse("Order fetched.", data));
  } catch (error) {
    return handleOrderActionError(res, error);
  }
};

export const confirmOrderController = async (req: Request, res: Response) => {
  const storeId = storeIdOf(req);
  if (!storeId) return noStoreResponse(res);

  const orderNumber = String(req.params.orderNumber);
  try {
    const data = await confirmOrder(storeId, orderNumber);
    return res.status(200).json(successResponse("Order confirmed.", data));
  } catch (error) {
    return handleOrderActionError(res, error);
  }
};

export const cancelOrderController = async (req: Request, res: Response) => {
  const storeId = storeIdOf(req);
  if (!storeId) return noStoreResponse(res);

  const orderNumber = String(req.params.orderNumber);
  const reason =
    typeof req.body?.reason === "string" ? req.body.reason : undefined;
  try {
    const data = await cancelOrder(storeId, orderNumber, reason);
    return res.status(200).json(successResponse("Order cancelled.", data));
  } catch (error) {
    return handleOrderActionError(res, error);
  }
};

export const undoOrderController = async (req: Request, res: Response) => {
  const storeId = storeIdOf(req);
  if (!storeId) return noStoreResponse(res);

  const orderNumber = String(req.params.orderNumber);
  try {
    const data = await undoOrder(storeId, orderNumber);
    return res.status(200).json(successResponse("Order reverted.", data));
  } catch (error) {
    return handleOrderActionError(res, error);
  }
};

export const shipOrderController = async (req: Request, res: Response) => {
  const storeId = storeIdOf(req);
  if (!storeId) return noStoreResponse(res);

  const orderNumber = String(req.params.orderNumber);
  try {
    const data = await shipOrder(storeId, orderNumber);
    return res.status(200).json(successResponse("Order marked as shipped.", data));
  } catch (error) {
    return handleOrderActionError(res, error);
  }
};

export const deliverOrderController = async (req: Request, res: Response) => {
  const storeId = storeIdOf(req);
  if (!storeId) return noStoreResponse(res);

  const orderNumber = String(req.params.orderNumber);
  try {
    const data = await deliverOrder(storeId, orderNumber);
    return res.status(200).json(successResponse("Order marked as delivered.", data));
  } catch (error) {
    return handleOrderActionError(res, error);
  }
};

export const getSettlementsController = async (
  req: Request,
  res: Response,
) => {
  const storeId = storeIdOf(req);
  if (!storeId) return noStoreResponse(res);

  const page = Math.max(Number(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 50);
  const status =
    typeof req.query.status === "string" ? req.query.status : undefined;

  const data = await getSettlements(storeId, { page, limit, status });
  return res.status(200).json(successResponse("Settlements fetched.", data));
};

export const getSettlementDetailController = async (
  req: Request,
  res: Response,
) => {
  const storeId = storeIdOf(req);
  if (!storeId) return noStoreResponse(res);

  try {
    const data = await getSettlementDetail(
      storeId,
      String(req.params.settlementId),
    );
    return res
      .status(200)
      .json(successResponse("Settlement fetched.", data));
  } catch (error) {
    return handleOrderActionError(res, error);
  }
};

export const getReturnsController = async (req: Request, res: Response) => {
  const storeId = storeIdOf(req);
  if (!storeId) return noStoreResponse(res);

  const page = Math.max(Number(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 50);

  const data = await getReturns(storeId, { page, limit });
  return res.status(200).json(successResponse("Returns fetched.", data));
};

export const getNotificationsController = async (
  req: Request,
  res: Response,
) => {
  const storeId = storeIdOf(req);
  if (!storeId) return noStoreResponse(res);

  const data = await getNotifications(storeId);
  return res.status(200).json(successResponse("Notifications fetched.", data));
};

export const markNotificationSeenController = async (
  req: Request,
  res: Response,
) => {
  const storeId = storeIdOf(req);
  if (!storeId) return noStoreResponse(res);

  await markNotificationSeen(storeId, String(req.params.notificationId));
  return res
    .status(200)
    .json(successResponse("Notification marked as seen.", null));
};

export const markAllNotificationsSeenController = async (
  req: Request,
  res: Response,
) => {
  const storeId = storeIdOf(req);
  if (!storeId) return noStoreResponse(res);

  await markAllNotificationsSeen(storeId);
  return res
    .status(200)
    .json(successResponse("Notifications marked as seen.", null));
};

export const getCustomersController = async (req: Request, res: Response) => {
  const storeId = storeIdOf(req);
  if (!storeId) return noStoreResponse(res);

  const page = Math.max(Number(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(req.query.limit) || 10, 10), 20);
  const search =
    typeof req.query.search === "string" ? req.query.search : undefined;

  const data = await getCustomers(storeId, { page, limit, search });
  return res.status(200).json(successResponse("Customers fetched.", data));
};

export const getCustomerDetailController = async (
  req: Request,
  res: Response,
) => {
  const storeId = storeIdOf(req);
  if (!storeId) return noStoreResponse(res);

  const customerId = String(req.params.customerId);
  try {
    const data = await getCustomerDetail(storeId, customerId);
    return res.status(200).json(successResponse("Customer fetched.", data));
  } catch (error) {
    return handleOrderActionError(res, error);
  }
};

export const getCustomerMetricsController = async (
  req: Request,
  res: Response,
) => {
  const storeId = storeIdOf(req);
  if (!storeId) return noStoreResponse(res);

  const data = await getCustomerMetrics(storeId);
  return res
    .status(200)
    .json(successResponse("Customer metrics fetched.", data));
};

/* -------------------------------------------------------------------------- */
/*                          Analytics overview endpoints                       */
/* -------------------------------------------------------------------------- */

const DAY_MS = 24 * 60 * 60 * 1000;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

interface ParsedRange {
  start: Date | null;
  endExclusive: Date | null;
}

/** Analytics ranges use India Standard Time (UTC+05:30, no DST). */
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

/** Returns 00:00 IST of the current IST day, as a UTC instant. */
const istTodayStart = (): Date => {
  const wall = new Date(Date.now() + IST_OFFSET_MS);
  return new Date(
    Date.UTC(wall.getUTCFullYear(), wall.getUTCMonth(), wall.getUTCDate()) -
      IST_OFFSET_MS,
  );
};

/**
 * Parses optional `?start=YYYY-MM-DD&end=YYYY-MM-DD` query params. When both
 * are absent the full history is used. Sends a 400 response and returns null
 * for malformed / incomplete ranges.
 *
 * Future dates hold no data, so `end` is clamped to today (IST) and a range
 * that starts after today is rejected.
 */
const parseAnalyticsRange = (
  req: Request,
  res: Response,
): ParsedRange | null => {
  const rawStart = typeof req.query.start === "string" ? req.query.start : "";
  const rawEnd = typeof req.query.end === "string" ? req.query.end : "";

  if (!rawStart && !rawEnd) return { start: null, endExclusive: null };

  if (!rawStart || !rawEnd) {
    res
      .status(400)
      .json(
        errorResponse(
          "Both start and end dates are required.",
          "INVALID_DATE_RANGE",
          400,
        ),
      );
    return null;
  }

  if (!DATE_PATTERN.test(rawStart) || !DATE_PATTERN.test(rawEnd)) {
    res
      .status(400)
      .json(
        errorResponse(
          "Invalid date format. Use YYYY-MM-DD.",
          "INVALID_DATE_RANGE",
          400,
        ),
      );
    return null;
  }

  // The seller picks IST calendar dates, so each edge is IST midnight.
  const start = new Date(`${rawStart}T00:00:00.000+05:30`);
  const parsedEnd = new Date(`${rawEnd}T00:00:00.000+05:30`);

  if (Number.isNaN(start.getTime()) || Number.isNaN(parsedEnd.getTime())) {
    res
      .status(400)
      .json(
        errorResponse(
          "Invalid date value.",
          "INVALID_DATE_RANGE",
          400,
        ),
      );
    return null;
  }

  if (start > parsedEnd) {
    res
      .status(400)
      .json(
        errorResponse(
          "Start date must be on or before the end date.",
          "INVALID_DATE_RANGE",
          400,
        ),
      );
    return null;
  }

  const today = istTodayStart();

  if (start > today) {
    res
      .status(400)
      .json(
        errorResponse(
          "Future dates are not allowed.",
          "INVALID_DATE_RANGE",
          400,
        ),
      );
    return null;
  }

  const end = parsedEnd > today ? today : parsedEnd;

  return { start, endExclusive: new Date(end.getTime() + DAY_MS) };
};

const parseLimit = (
  req: Request,
  fallback: number,
  min: number,
  max: number,
): number =>
  Math.min(Math.max(Number(req.query.limit) || fallback, min), max);

const parseEngagementChannel = (value: unknown): EngagementChannelFilter => {
  const normalized = typeof value === "string" ? value.toUpperCase() : "ALL";
  if (
    normalized === "MARKETPLACE" ||
    normalized === "STOREFRONT" ||
    normalized === "WISHLIST"
  ) {
    return normalized;
  }
  return "ALL";
};

const parseEngagementProductSort = (
  value: unknown,
): EngagementProductSort => {
  const normalized =
    typeof value === "string" ? value.toLowerCase() : "interest";
  if (normalized === "value" || normalized === "age" || normalized === "recent") {
    return normalized;
  }
  return "interest";
};

const parseEngagementCustomerSort = (
  value: unknown,
): EngagementCustomerSort => {
  const normalized =
    typeof value === "string" ? value.toLowerCase() : "activity";
  if (
    normalized === "value" ||
    normalized === "age" ||
    normalized === "recent" ||
    normalized === "name"
  ) {
    return normalized;
  }
  return "activity";
};

const parseRetentionStatus = (
  value: unknown,
): OrderRetentionStatusFilter => {
  const normalized = typeof value === "string" ? value.toUpperCase() : "ALL";
  if (
    normalized === "RECOVERED" ||
    normalized === "RETURNED_NOT_RETAINED" ||
    normalized === "NEVER_RETURNED"
  ) {
    return normalized;
  }
  return "ALL";
};

const parseRetentionSort = (value: unknown): OrderRetentionSort => {
  const normalized =
    typeof value === "string" ? value.toLowerCase() : "recent";
  if (
    normalized === "value" ||
    normalized === "cancellations" ||
    normalized === "name"
  ) {
    return normalized;
  }
  return "recent";
};

const parseSearchQuery = (value: unknown): string | undefined =>
  typeof value === "string" && value.trim()
    ? value.trim().slice(0, 120)
    : undefined;

export const getAnalyticsWindowController = async (
  req: Request,
  res: Response,
) => {
  const storeId = storeIdOf(req);
  if (!storeId) return noStoreResponse(res);

  const data = await getAnalyticsWindow(storeId);
  return res
    .status(200)
    .json(successResponse("Analytics window fetched.", data));
};

export const getAnalyticsOverviewController = async (
  req: Request,
  res: Response,
) => {
  const storeId = storeIdOf(req);
  if (!storeId) return noStoreResponse(res);

  const range = parseAnalyticsRange(req, res);
  if (!range) return;

  const data = await getAnalyticsOverview(
    storeId,
    range.start,
    range.endExclusive,
  );
  return res
    .status(200)
    .json(successResponse("Analytics overview fetched.", data));
};

export const getAnalyticsRevenueTrendController = async (
  req: Request,
  res: Response,
) => {
  const storeId = storeIdOf(req);
  if (!storeId) return noStoreResponse(res);

  const range = parseAnalyticsRange(req, res);
  if (!range) return;

  const data = await getAnalyticsRevenueTrend(
    storeId,
    range.start,
    range.endExclusive,
  );
  return res
    .status(200)
    .json(successResponse("Analytics revenue trend fetched.", data));
};

export const getAnalyticsTrafficController = async (
  req: Request,
  res: Response,
) => {
  const storeId = storeIdOf(req);
  if (!storeId) return noStoreResponse(res);

  const range = parseAnalyticsRange(req, res);
  if (!range) return;

  const data = await getAnalyticsTraffic(
    storeId,
    range.start,
    range.endExclusive,
  );
  return res
    .status(200)
    .json(successResponse("Analytics traffic fetched.", data));
};

export const getAnalyticsVisitorsController = async (
  req: Request,
  res: Response,
) => {
  const storeId = storeIdOf(req);
  if (!storeId) return noStoreResponse(res);

  const range = parseAnalyticsRange(req, res);
  if (!range) return;

  const data = await getAnalyticsVisitors(
    storeId,
    range.start,
    range.endExclusive,
  );
  return res
    .status(200)
    .json(successResponse("Analytics visitors fetched.", data));
};

export const getAnalyticsTrafficSourcesController = async (
  req: Request,
  res: Response,
) => {
  const storeId = storeIdOf(req);
  if (!storeId) return noStoreResponse(res);

  const range = parseAnalyticsRange(req, res);
  if (!range) return;

  const data = await getAnalyticsTrafficSources(
    storeId,
    range.start,
    range.endExclusive,
  );
  return res
    .status(200)
    .json(successResponse("Analytics traffic sources fetched.", data));
};

export const getAnalyticsStorefrontController = async (
  req: Request,
  res: Response,
) => {
  const storeId = storeIdOf(req);
  if (!storeId) return noStoreResponse(res);

  const range = parseAnalyticsRange(req, res);
  if (!range) return;

  const data = await getAnalyticsStorefront(
    storeId,
    range.start,
    range.endExclusive,
  );
  return res
    .status(200)
    .json(successResponse("Analytics storefront fetched.", data));
};

export const getAnalyticsDailyStatsController = async (
  req: Request,
  res: Response,
) => {
  const storeId = storeIdOf(req);
  if (!storeId) return noStoreResponse(res);

  const range = parseAnalyticsRange(req, res);
  if (!range) return;

  const data = await getAnalyticsDailyStats(
    storeId,
    range.start,
    range.endExclusive,
  );
  return res
    .status(200)
    .json(successResponse("Analytics daily stats fetched.", data));
};

export const getAnalyticsBreakdownController = async (
  req: Request,
  res: Response,
) => {
  const storeId = storeIdOf(req);
  if (!storeId) return noStoreResponse(res);

  const range = parseAnalyticsRange(req, res);
  if (!range) return;

  const data = await getAnalyticsBreakdown(
    storeId,
    range.start,
    range.endExclusive,
  );
  return res
    .status(200)
    .json(successResponse("Analytics breakdown fetched.", data));
};

export const getAnalyticsTopProductsController = async (
  req: Request,
  res: Response,
) => {
  const storeId = storeIdOf(req);
  if (!storeId) return noStoreResponse(res);

  const range = parseAnalyticsRange(req, res);
  if (!range) return;

  const limit = parseLimit(req, 5, 3, 10);
  const data = await getAnalyticsTopProducts(
    storeId,
    range.start,
    range.endExclusive,
    limit,
  );
  return res
    .status(200)
    .json(successResponse("Top products fetched.", data));
};

export const getAnalyticsProductSummaryController = async (
  req: Request,
  res: Response,
) => {
  const storeId = storeIdOf(req);
  if (!storeId) return noStoreResponse(res);

  const range = parseAnalyticsRange(req, res);
  if (!range) return;

  const limit = parseLimit(req, 10, 3, 20);
  const data = await getAnalyticsProductSummary(
    storeId,
    range.start,
    range.endExclusive,
    limit,
  );
  return res
    .status(200)
    .json(successResponse("Product analytics fetched.", data));
};

export const getAnalyticsProductClicksViewsController = async (
  req: Request,
  res: Response,
) => {
  const storeId = storeIdOf(req);
  if (!storeId) return noStoreResponse(res);

  const range = parseAnalyticsRange(req, res);
  if (!range) return;

  const page = Math.max(Math.floor(Number(req.query.page)) || 1, 1);
  const limit = Math.min(
    Math.max(Math.floor(Number(req.query.limit)) || 10, 1),
    20,
  );
  const search =
    typeof req.query.search === "string"
      ? req.query.search.trim().slice(0, 120) || undefined
      : undefined;

  const data = await getAnalyticsProductClicksViews(storeId, {
    page,
    limit,
    search,
    start: range.start,
    endExclusive: range.endExclusive,
  });
  return res
    .status(200)
    .json(successResponse("Product clicks and views fetched.", data));
};

export const getAnalyticsWeekdayController = async (
  req: Request,
  res: Response,
) => {
  const storeId = storeIdOf(req);
  if (!storeId) return noStoreResponse(res);

  const range = parseAnalyticsRange(req, res);
  if (!range) return;

  const data = await getAnalyticsWeekday(
    storeId,
    range.start,
    range.endExclusive,
  );
  return res
    .status(200)
    .json(successResponse("Analytics weekday fetched.", data));
};

export const getAnalyticsOrderValueController = async (
  req: Request,
  res: Response,
) => {
  const storeId = storeIdOf(req);
  if (!storeId) return noStoreResponse(res);

  const range = parseAnalyticsRange(req, res);
  if (!range) return;

  const data = await getAnalyticsOrderValue(
    storeId,
    range.start,
    range.endExclusive,
  );
  return res
    .status(200)
    .json(successResponse("Analytics order value fetched.", data));
};

export const getAnalyticsCustomerGrowthController = async (
  req: Request,
  res: Response,
) => {
  const storeId = storeIdOf(req);
  if (!storeId) return noStoreResponse(res);

  const range = parseAnalyticsRange(req, res);
  if (!range) return;

  const data = await getAnalyticsCustomerGrowth(
    storeId,
    range.start,
    range.endExclusive,
  );
  return res
    .status(200)
    .json(successResponse("Analytics customer growth fetched.", data));
};

export const getAnalyticsCustomerSummaryController = async (
  req: Request,
  res: Response,
) => {
  const storeId = storeIdOf(req);
  if (!storeId) return noStoreResponse(res);

  const range = parseAnalyticsRange(req, res);
  if (!range) return;

  const data = await getAnalyticsCustomerSummary(
    storeId,
    range.start,
    range.endExclusive,
  );
  return res
    .status(200)
    .json(successResponse("Customer analytics fetched.", data));
};

export const getAnalyticsTopCustomersController = async (
  req: Request,
  res: Response,
) => {
  const storeId = storeIdOf(req);
  if (!storeId) return noStoreResponse(res);

  const range = parseAnalyticsRange(req, res);
  if (!range) return;

  const limit = parseLimit(req, 5, 3, 10);
  const data = await getAnalyticsTopCustomers(
    storeId,
    range.start,
    range.endExclusive,
    limit,
  );
  return res
    .status(200)
    .json(successResponse("Top customers fetched.", data));
};

export const getAnalyticsSalesSummaryController = async (
  req: Request,
  res: Response,
) => {
  const storeId = storeIdOf(req);
  if (!storeId) return noStoreResponse(res);

  const range = parseAnalyticsRange(req, res);
  if (!range) return;

  const data = await getAnalyticsSalesSummary(
    storeId,
    range.start,
    range.endExclusive,
  );
  return res
    .status(200)
    .json(successResponse("Sales summary fetched.", data));
};

export const getAnalyticsSalesHoursController = async (
  req: Request,
  res: Response,
) => {
  const storeId = storeIdOf(req);
  if (!storeId) return noStoreResponse(res);

  const range = parseAnalyticsRange(req, res);
  if (!range) return;

  const data = await getAnalyticsSalesHours(
    storeId,
    range.start,
    range.endExclusive,
  );
  return res
    .status(200)
    .json(successResponse("Sales hours fetched.", data));
};

export const getAnalyticsRefundsController = async (
  req: Request,
  res: Response,
) => {
  const storeId = storeIdOf(req);
  if (!storeId) return noStoreResponse(res);

  const range = parseAnalyticsRange(req, res);
  if (!range) return;

  const data = await getAnalyticsRefunds(
    storeId,
    range.start,
    range.endExclusive,
  );
  return res
    .status(200)
    .json(successResponse("Refunds fetched.", data));
};

export const getCartWishlistSummaryController = async (
  req: Request,
  res: Response,
) => {
  const storeId = storeIdOf(req);
  if (!storeId) return noStoreResponse(res);

  const range = parseAnalyticsRange(req, res);
  if (!range) return;

  const data = await getCartWishlistSummary(
    storeId,
    range.start,
    range.endExclusive,
  );
  return res
    .status(200)
    .json(successResponse("Cart and wishlist summary fetched.", data));
};

export const getCartWishlistProductsController = async (
  req: Request,
  res: Response,
) => {
  const storeId = storeIdOf(req);
  if (!storeId) return noStoreResponse(res);

  const range = parseAnalyticsRange(req, res);
  if (!range) return;

  const page = Math.max(Math.floor(Number(req.query.page)) || 1, 1);
  const limit = Math.min(
    Math.max(Math.floor(Number(req.query.limit)) || 10, 1),
    20,
  );
  const data = await getCartWishlistProducts(storeId, {
    start: range.start,
    endExclusive: range.endExclusive,
    page,
    limit,
    search: parseSearchQuery(req.query.search),
    channel: parseEngagementChannel(req.query.channel),
    sort: parseEngagementProductSort(req.query.sort),
  });
  return res
    .status(200)
    .json(successResponse("Cart and wishlist products fetched.", data));
};

export const getCartWishlistCustomersController = async (
  req: Request,
  res: Response,
) => {
  const storeId = storeIdOf(req);
  if (!storeId) return noStoreResponse(res);

  const range = parseAnalyticsRange(req, res);
  if (!range) return;

  const page = Math.max(Math.floor(Number(req.query.page)) || 1, 1);
  const limit = Math.min(
    Math.max(Math.floor(Number(req.query.limit)) || 10, 1),
    20,
  );
  const data = await getCartWishlistCustomers(storeId, {
    start: range.start,
    endExclusive: range.endExclusive,
    page,
    limit,
    search: parseSearchQuery(req.query.search),
    channel: parseEngagementChannel(req.query.channel),
    sort: parseEngagementCustomerSort(req.query.sort),
  });
  return res
    .status(200)
    .json(successResponse("Cart and wishlist customers fetched.", data));
};

export const getCartWishlistCustomerItemsController = async (
  req: Request,
  res: Response,
) => {
  const storeId = storeIdOf(req);
  if (!storeId) return noStoreResponse(res);

  const range = parseAnalyticsRange(req, res);
  if (!range) return;

  const userId = String(req.params.userId || "").trim();
  if (!userId) {
    return res
      .status(400)
      .json(errorResponse("Customer id is required.", "INVALID_CUSTOMER_ID", 400));
  }

  const page = Math.max(Math.floor(Number(req.query.page)) || 1, 1);
  const limit = Math.min(
    Math.max(Math.floor(Number(req.query.limit)) || 10, 1),
    20,
  );
  const data = await getCartWishlistCustomerItems(storeId, userId, {
    start: range.start,
    endExclusive: range.endExclusive,
    page,
    limit,
    channel: parseEngagementChannel(req.query.channel),
  });
  return res
    .status(200)
    .json(successResponse("Customer cart and wishlist items fetched.", data));
};

export const getOrderAcceptanceSummaryController = async (
  req: Request,
  res: Response,
) => {
  const storeId = storeIdOf(req);
  if (!storeId) return noStoreResponse(res);

  const range = parseAnalyticsRange(req, res);
  if (!range) return;

  const data = await getOrderAcceptanceSummary(
    storeId,
    range.start,
    range.endExclusive,
  );
  return res
    .status(200)
    .json(successResponse("Order acceptance analytics fetched.", data));
};

const parseDashboardSearchQuery = (
  req: Request,
  res: Response,
): string | null => {
  const query =
    typeof req.query.q === "string" ? req.query.q.trim() : "";
  if (query.length < 3) {
    res
      .status(400)
      .json(
        errorResponse(
          "Search query must be at least 3 characters.",
          "INVALID_SEARCH_QUERY",
          400,
        ),
      );
    return null;
  }
  return query;
};

export const searchDashboardController = async (
  req: Request,
  res: Response,
) => {
  res.setHeader("Cache-Control", "no-store");
  const storeId = storeIdOf(req);
  if (!storeId) return noStoreResponse(res);

  const query = parseDashboardSearchQuery(req, res);
  if (!query) return;

  try {
    const data = await searchDashboard(query, storeId);
    return res.status(200).json(data);
  } catch (error) {
    console.error("Dashboard search failed:", error);
    return res
      .status(500)
      .json(errorResponse("Dashboard search failed.", "SEARCH_FAILED", 500));
  }
};

export const searchDashboardPagesController = async (
  req: Request,
  res: Response,
) => {
  res.setHeader("Cache-Control", "no-store");
  if (!storeIdOf(req)) return noStoreResponse(res);

  const query = parseDashboardSearchQuery(req, res);
  if (!query) return;

  try {
    const data = await searchDashboardPages(query);
    return res.status(200).json(data);
  } catch (error) {
    console.error("Dashboard page search failed:", error);
    return res
      .status(500)
      .json(errorResponse("Dashboard search failed.", "SEARCH_FAILED", 500));
  }
};

export const searchDashboardEntitiesController = async (
  req: Request,
  res: Response,
) => {
  res.setHeader("Cache-Control", "no-store");
  const storeId = storeIdOf(req);
  if (!storeId) return noStoreResponse(res);

  const query = parseDashboardSearchQuery(req, res);
  if (!query) return;

  try {
    const data = await searchDashboardEntities(query, storeId);
    return res.status(200).json(data);
  } catch (error) {
    console.error("Dashboard entity search failed:", error);
    return res
      .status(500)
      .json(errorResponse("Dashboard search failed.", "SEARCH_FAILED", 500));
  }
};

export const getOrderAcceptanceCustomersController = async (
  req: Request,
  res: Response,
) => {
  const storeId = storeIdOf(req);
  if (!storeId) return noStoreResponse(res);

  const range = parseAnalyticsRange(req, res);
  if (!range) return;

  const page = Math.max(Math.floor(Number(req.query.page)) || 1, 1);
  const limit = Math.min(
    Math.max(Math.floor(Number(req.query.limit)) || 10, 1),
    20,
  );
  const data = await getOrderAcceptanceCustomers(storeId, {
    start: range.start,
    endExclusive: range.endExclusive,
    page,
    limit,
    search: parseSearchQuery(req.query.search),
    status: parseRetentionStatus(req.query.status),
    sort: parseRetentionSort(req.query.sort),
  });
  return res
    .status(200)
    .json(successResponse("Order cancellation customer retention fetched.", data));
};
