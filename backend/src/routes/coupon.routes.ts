import { Router } from "express";
import { authenticate } from "../middleware/auth.middleware.js";
import { dashboardGuard } from "../middleware/dashboard.middleware.js";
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
  dashboardGuard,
  getCouponCategoriesController,
);
couponRouter.get(
  "/coupons/targets/variants",
  authenticate,
  dashboardGuard,
  getCouponVariantsController,
);
couponRouter.get(
  "/coupons/:couponId/stats",
  authenticate,
  dashboardGuard,
  getCouponStatsController,
);
couponRouter.patch(
  "/coupons/:couponId",
  authenticate,
  dashboardGuard,
  updateCouponController,
);
couponRouter.patch(
  "/coupons/:couponId/status",
  authenticate,
  dashboardGuard,
  updateCouponStatusController,
);
couponRouter.delete(
  "/coupons/:couponId",
  authenticate,
  dashboardGuard,
  deleteCouponController,
);
couponRouter.get(
  "/coupons",
  authenticate,
  dashboardGuard,
  getCouponsController,
);
couponRouter.post(
  "/coupons",
  authenticate,
  dashboardGuard,
  createCouponController,
);

export default couponRouter;
