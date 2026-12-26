import {
  Router,
  type NextFunction,
  type Request,
  type Response,
} from "express";
import { authenticate } from "../middleware/auth.middleware.js";
import { dashboardGuard } from "../middleware/dashboard.middleware.js";
import {
  getStatsController,
  getRevenueTrendController,
  getOrdersWeekController,
  getRecentOrdersController,
  getStoreHealthController,
  getActivityController,
  getStoresController,
  getOrdersController,
  getOrderMetricsController,
  getOrderCountsController,
  getOrderDetailController,
  confirmOrderController,
  cancelOrderController,
  undoOrderController,
  shipOrderController,
  deliverOrderController,
  getSettlementsController,
  getSettlementDetailController,
  getReturnsController,
  getNotificationsController,
  markNotificationSeenController,
  markAllNotificationsSeenController,
  getCustomersController,
  getCustomerDetailController,
  getCustomerMetricsController,
  getAnalyticsOverviewController,
  getAnalyticsWindowController,
  getAnalyticsRevenueTrendController,
  getAnalyticsTrafficController,
  getAnalyticsVisitorsController,
  getAnalyticsTrafficSourcesController,
  getAnalyticsStorefrontController,
  getAnalyticsDailyStatsController,
  getAnalyticsBreakdownController,
  getAnalyticsTopProductsController,
  getAnalyticsProductSummaryController,
  getAnalyticsProductClicksViewsController,
  getAnalyticsWeekdayController,
  getAnalyticsOrderValueController,
  getAnalyticsCustomerGrowthController,
  getAnalyticsCustomerSummaryController,
  getAnalyticsTopCustomersController,
  getAnalyticsSalesSummaryController,
  getAnalyticsSalesHoursController,
  getAnalyticsRefundsController,
  getCartWishlistSummaryController,
  getCartWishlistProductsController,
  getCartWishlistCustomersController,
  getCartWishlistCustomerItemsController,
  getOrderAcceptanceSummaryController,
  getOrderAcceptanceCustomersController,
  searchDashboardController,
  searchDashboardPagesController,
  searchDashboardEntitiesController,
} from "../controllers/dashboard.controller.js";
import {
  getDesignController,
  saveDesignController,
} from "../controllers/design.controller.js";
import {
  getAnnouncementsController,
  updateAnnouncementController,
} from "../controllers/announcement.controller.js";
import {
  cachedAnalyticsHandler,
  invalidateDashboardAnalyticsOnWrite,
} from "../lib/dashboard-response-cache.js";

const dashboardRouter = Router();

// The store switcher must work before an active store is resolved.
dashboardRouter.get("/stores", authenticate, getStoresController);

const noStoreSearch = (
  _req: Request,
  res: Response,
  next: NextFunction,
) => {
  res.setHeader("Cache-Control", "no-store");
  next();
};

dashboardRouter.get(
  "/search/pages",
  noStoreSearch,
  authenticate,
  dashboardGuard,
  searchDashboardPagesController,
);

dashboardRouter.get(
  "/search/entities",
  noStoreSearch,
  authenticate,
  dashboardGuard,
  searchDashboardEntitiesController,
);

dashboardRouter.get(
  "/search",
  noStoreSearch,
  authenticate,
  dashboardGuard,
  searchDashboardController,
);

// All remaining dashboard routes require authentication + store access.
dashboardRouter.use(authenticate, dashboardGuard);
dashboardRouter.use(invalidateDashboardAnalyticsOnWrite);

dashboardRouter.get("/design", getDesignController);
dashboardRouter.patch("/design", saveDesignController);
dashboardRouter.get("/announcements", getAnnouncementsController);
dashboardRouter.patch(
  "/announcements/:announcementId",
  updateAnnouncementController,
);
dashboardRouter.get("/settlements", getSettlementsController);
dashboardRouter.get(
  "/settlements/:settlementId",
  getSettlementDetailController,
);
dashboardRouter.get("/returns", getReturnsController);
dashboardRouter.get("/notifications", getNotificationsController);
dashboardRouter.patch(
  "/notifications/seen-all",
  markAllNotificationsSeenController,
);
dashboardRouter.patch(
  "/notifications/:notificationId/seen",
  markNotificationSeenController,
);
dashboardRouter.get("/orders", getOrdersController);
dashboardRouter.get("/order-metrics", getOrderMetricsController);
dashboardRouter.get("/order-counts", getOrderCountsController);
dashboardRouter.get("/orders/:orderNumber", getOrderDetailController);
dashboardRouter.post("/orders/:orderNumber/confirm", confirmOrderController);
dashboardRouter.post("/orders/:orderNumber/cancel", cancelOrderController);
dashboardRouter.post("/orders/:orderNumber/undo", undoOrderController);
dashboardRouter.post("/orders/:orderNumber/ship", shipOrderController);
dashboardRouter.post("/orders/:orderNumber/deliver", deliverOrderController);

dashboardRouter.get("/customers", getCustomersController);
dashboardRouter.get("/customer-metrics", getCustomerMetricsController);
dashboardRouter.get("/customers/:customerId", getCustomerDetailController);

const cachedAnalytics = (handler: Parameters<typeof cachedAnalyticsHandler>[0]) =>
  cachedAnalyticsHandler(handler);

dashboardRouter.get(
  "/analytics/window",
  cachedAnalytics(getAnalyticsWindowController),
);
dashboardRouter.get(
  "/analytics/overview",
  cachedAnalytics(getAnalyticsOverviewController),
);
dashboardRouter.get(
  "/analytics/revenue-trend",
  cachedAnalytics(getAnalyticsRevenueTrendController),
);
dashboardRouter.get(
  "/analytics/traffic",
  cachedAnalytics(getAnalyticsTrafficController),
);
dashboardRouter.get(
  "/analytics/visitors",
  cachedAnalytics(getAnalyticsVisitorsController),
);
dashboardRouter.get(
  "/analytics/traffic-sources",
  cachedAnalytics(getAnalyticsTrafficSourcesController),
);
dashboardRouter.get(
  "/analytics/storefront",
  cachedAnalytics(getAnalyticsStorefrontController),
);
dashboardRouter.get(
  "/analytics/daily-stats",
  cachedAnalytics(getAnalyticsDailyStatsController),
);
dashboardRouter.get(
  "/analytics/breakdown",
  cachedAnalytics(getAnalyticsBreakdownController),
);
dashboardRouter.get(
  "/analytics/top-products",
  cachedAnalytics(getAnalyticsTopProductsController),
);
dashboardRouter.get(
  "/analytics/product-summary",
  cachedAnalytics(getAnalyticsProductSummaryController),
);
dashboardRouter.get(
  "/analytics/clicks-and-views",
  cachedAnalytics(getAnalyticsProductClicksViewsController),
);
dashboardRouter.get(
  "/analytics/weekday",
  cachedAnalytics(getAnalyticsWeekdayController),
);
dashboardRouter.get(
  "/analytics/order-value",
  cachedAnalytics(getAnalyticsOrderValueController),
);
dashboardRouter.get(
  "/analytics/customer-growth",
  cachedAnalytics(getAnalyticsCustomerGrowthController),
);
dashboardRouter.get(
  "/analytics/customer-summary",
  cachedAnalytics(getAnalyticsCustomerSummaryController),
);
dashboardRouter.get(
  "/analytics/top-customers",
  cachedAnalytics(getAnalyticsTopCustomersController),
);
dashboardRouter.get(
  "/analytics/sales-summary",
  cachedAnalytics(getAnalyticsSalesSummaryController),
);
dashboardRouter.get(
  "/analytics/sales-hours",
  cachedAnalytics(getAnalyticsSalesHoursController),
);
dashboardRouter.get(
  "/analytics/refunds",
  cachedAnalytics(getAnalyticsRefundsController),
);
dashboardRouter.get(
  "/analytics/cart-wishlist/summary",
  cachedAnalytics(getCartWishlistSummaryController),
);
dashboardRouter.get(
  "/analytics/cart-wishlist/products",
  cachedAnalytics(getCartWishlistProductsController),
);
dashboardRouter.get(
  "/analytics/cart-wishlist/customers",
  cachedAnalytics(getCartWishlistCustomersController),
);
dashboardRouter.get(
  "/analytics/cart-wishlist/customers/:userId/items",
  cachedAnalytics(getCartWishlistCustomerItemsController),
);
dashboardRouter.get(
  "/analytics/order-acceptance/summary",
  cachedAnalytics(getOrderAcceptanceSummaryController),
);
dashboardRouter.get(
  "/analytics/order-acceptance/customers",
  cachedAnalytics(getOrderAcceptanceCustomersController),
);

dashboardRouter.get("/stats", getStatsController);
dashboardRouter.get("/revenue-trend", getRevenueTrendController);
dashboardRouter.get("/orders-week", getOrdersWeekController);
dashboardRouter.get("/recent-orders", getRecentOrdersController);
dashboardRouter.get("/store-health", getStoreHealthController);
dashboardRouter.get("/activity", getActivityController);

export default dashboardRouter;
