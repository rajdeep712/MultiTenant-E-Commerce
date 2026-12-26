import { Router } from "express";
import { authenticate } from "../middleware/auth.middleware.js";
import { dashboardGuard } from "../middleware/dashboard.middleware.js";
import { invalidateDashboardAnalyticsOnWrite } from "../lib/dashboard-response-cache.js";
import {
  createCouponController,
  deleteCouponController,
  getCouponCategoriesController,
  getCouponStatsController,
  getCouponsController,
  getCouponVariantsController,
  updateCouponController,
  updateCouponStatusController,
} from "../controllers/coupon.controller.js";

const couponRouter = Router();

couponRouter.get(
  "/coupons/targets/categories",
  authenticate,
  dashboardGuard, invalidateDashboardAnalyticsOnWrite,
  getCouponCategoriesController,
);
couponRouter.get(
  "/coupons/targets/variants",
  authenticate,
  dashboardGuard, invalidateDashboardAnalyticsOnWrite,
  getCouponVariantsController,
);
couponRouter.get(
  "/coupons/:couponId/stats",
  authenticate,
  dashboardGuard, invalidateDashboardAnalyticsOnWrite,
  getCouponStatsController,
);
couponRouter.patch(
  "/coupons/:couponId",
  authenticate,
  dashboardGuard, invalidateDashboardAnalyticsOnWrite,
  updateCouponController,
);
couponRouter.patch(
  "/coupons/:couponId/status",
  authenticate,
  dashboardGuard, invalidateDashboardAnalyticsOnWrite,
  updateCouponStatusController,
);
couponRouter.delete(
  "/coupons/:couponId",
  authenticate,
  dashboardGuard, invalidateDashboardAnalyticsOnWrite,
  deleteCouponController,
);
couponRouter.get(
  "/coupons",
  authenticate,
  dashboardGuard, invalidateDashboardAnalyticsOnWrite,
  getCouponsController,
);
couponRouter.post(
  "/coupons",
  authenticate,
  dashboardGuard, invalidateDashboardAnalyticsOnWrite,
  createCouponController,
);

export default couponRouter;
