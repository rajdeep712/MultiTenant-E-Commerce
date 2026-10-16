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
  getCustomersController,
  getCustomerDetailController,
  getCustomerMetricsController,
  getAnalyticsOverviewController,
  getAnalyticsRevenueTrendController,
  getAnalyticsTrafficController,
  getAnalyticsBreakdownController,
  getAnalyticsTopProductsController,
  getAnalyticsWeekdayController,
  getAnalyticsOrderValueController,
  getAnalyticsCustomerGrowthController,
  getAnalyticsTopCustomersController,
} from "../controllers/dashboard.controller.js";

const dashboardRouter = Router();

// All dashboard analytics routes require authentication + store ownership
dashboardRouter.use(authenticate, dashboardGuard);

dashboardRouter.get("/stores", getStoresController);
dashboardRouter.get("/orders", getOrdersController);
dashboardRouter.get("/order-metrics", getOrderMetricsController);
dashboardRouter.get("/order-counts", getOrderCountsController);
dashboardRouter.get("/orders/:orderNumber", getOrderDetailController);
dashboardRouter.post("/orders/:orderNumber/confirm", confirmOrderController);
dashboardRouter.post("/orders/:orderNumber/cancel", cancelOrderController);
dashboardRouter.post("/orders/:orderNumber/undo", undoOrderController);

dashboardRouter.get("/customers", getCustomersController);
dashboardRouter.get("/customer-metrics", getCustomerMetricsController);
dashboardRouter.get("/customers/:customerId", getCustomerDetailController);

dashboardRouter.get("/analytics/overview", getAnalyticsOverviewController);
dashboardRouter.get(
  "/analytics/revenue-trend",
  getAnalyticsRevenueTrendController,
);
dashboardRouter.get("/analytics/traffic", getAnalyticsTrafficController);
dashboardRouter.get("/analytics/breakdown", getAnalyticsBreakdownController);
dashboardRouter.get(
  "/analytics/top-products",
  getAnalyticsTopProductsController,
);
dashboardRouter.get("/analytics/weekday", getAnalyticsWeekdayController);
dashboardRouter.get("/analytics/order-value", getAnalyticsOrderValueController);
dashboardRouter.get(
  "/analytics/customer-growth",
  getAnalyticsCustomerGrowthController,
);
dashboardRouter.get(
  "/analytics/top-customers",
  getAnalyticsTopCustomersController,
);

dashboardRouter.get("/stats", getStatsController);
dashboardRouter.get("/revenue-trend", getRevenueTrendController);
dashboardRouter.get("/orders-week", getOrdersWeekController);
dashboardRouter.get("/recent-orders", getRecentOrdersController);
dashboardRouter.get("/store-health", getStoreHealthController);
dashboardRouter.get("/activity", getActivityController);

export default dashboardRouter;
