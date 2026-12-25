import { Router } from "express";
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
} from "../controllers/dashboard.controller.js";
import {
  getDesignController,
  saveDesignController,
} from "../controllers/design.controller.js";
import {
  getAnnouncementsController,
  updateAnnouncementController,
} from "../controllers/announcement.controller.js";

const dashboardRouter = Router();

// The store switcher must work before an active store is resolved.
dashboardRouter.get("/stores", authenticate, getStoresController);

// All remaining dashboard routes require authentication + store access.
dashboardRouter.use(authenticate, dashboardGuard);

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

dashboardRouter.get("/analytics/overview", getAnalyticsOverviewController);
dashboardRouter.get(
  "/analytics/revenue-trend",
  getAnalyticsRevenueTrendController,
);
dashboardRouter.get("/analytics/traffic", getAnalyticsTrafficController);
dashboardRouter.get(
  "/analytics/visitors",
  getAnalyticsVisitorsController,
);
dashboardRouter.get(
  "/analytics/traffic-sources",
  getAnalyticsTrafficSourcesController,
);
dashboardRouter.get(
  "/analytics/storefront",
  getAnalyticsStorefrontController,
);
dashboardRouter.get(
  "/analytics/daily-stats",
  getAnalyticsDailyStatsController,
);
dashboardRouter.get("/analytics/breakdown", getAnalyticsBreakdownController);
dashboardRouter.get(
  "/analytics/top-products",
  getAnalyticsTopProductsController,
);
dashboardRouter.get(
  "/analytics/product-summary",
  getAnalyticsProductSummaryController,
);
dashboardRouter.get(
  "/analytics/clicks-and-views",
  getAnalyticsProductClicksViewsController,
);
dashboardRouter.get("/analytics/weekday", getAnalyticsWeekdayController);
dashboardRouter.get("/analytics/order-value", getAnalyticsOrderValueController);
dashboardRouter.get(
  "/analytics/customer-growth",
  getAnalyticsCustomerGrowthController,
);
dashboardRouter.get(
  "/analytics/customer-summary",
  getAnalyticsCustomerSummaryController,
);
dashboardRouter.get(
  "/analytics/top-customers",
  getAnalyticsTopCustomersController,
);
dashboardRouter.get(
  "/analytics/sales-summary",
  getAnalyticsSalesSummaryController,
);
dashboardRouter.get(
  "/analytics/sales-hours",
  getAnalyticsSalesHoursController,
);
dashboardRouter.get("/analytics/refunds", getAnalyticsRefundsController);
dashboardRouter.get(
  "/analytics/cart-wishlist/summary",
  getCartWishlistSummaryController,
);
dashboardRouter.get(
  "/analytics/cart-wishlist/products",
  getCartWishlistProductsController,
);
dashboardRouter.get(
  "/analytics/cart-wishlist/customers",
  getCartWishlistCustomersController,
);
dashboardRouter.get(
  "/analytics/cart-wishlist/customers/:userId/items",
  getCartWishlistCustomerItemsController,
);
dashboardRouter.get(
  "/analytics/order-acceptance/summary",
  getOrderAcceptanceSummaryController,
);
dashboardRouter.get(
  "/analytics/order-acceptance/customers",
  getOrderAcceptanceCustomersController,
);

dashboardRouter.get("/stats", getStatsController);
dashboardRouter.get("/revenue-trend", getRevenueTrendController);
dashboardRouter.get("/orders-week", getOrdersWeekController);
dashboardRouter.get("/recent-orders", getRecentOrdersController);
dashboardRouter.get("/store-health", getStoreHealthController);
dashboardRouter.get("/activity", getActivityController);

export default dashboardRouter;
