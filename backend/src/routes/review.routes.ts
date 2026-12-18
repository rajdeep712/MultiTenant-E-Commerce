import { Router } from "express";

import {
  createProductReviewController,
  getMyHelpfulVotesController,
  getReviewStatusController,
  listProductReviewsController,
  markReviewHelpfulController,
} from "../controllers/review.controller.js";
import {
  authenticate,
  optionalAuthenticate,
} from "../middleware/auth.middleware.js";
import { listCacheHeaders } from "../middleware/cacheHeaders.middleware.js";

const reviewRouter = Router();

reviewRouter.get(
  "/products/:slug/reviews",
  listCacheHeaders,
  listProductReviewsController,
);
reviewRouter.get(
  "/products/:slug/review-status",
  optionalAuthenticate,
  getReviewStatusController,
);
reviewRouter.post(
  "/products/:slug/reviews",
  authenticate,
  createProductReviewController,
);
reviewRouter.get(
  "/reviews/my-votes",
  authenticate,
  getMyHelpfulVotesController,
);
reviewRouter.post(
  "/reviews/:reviewId/helpful",
  authenticate,
  markReviewHelpfulController,
);

export default reviewRouter;
