import { Request, Response } from "express";

import {
  createProductReview,
  getMyHelpfulVotes,
  getReviewStatus,
  listProductReviews,
  markReviewHelpful,
} from "../services/review.service.js";
import { AppError } from "../utils/appError.js";
import { successResponse } from "../utils/apiResponse.js";

const first = (value: unknown): string | undefined =>
  typeof value === "string" ? value : undefined;

export const listProductReviewsController = async (
  req: Request,
  res: Response,
) => {
  const slug = first(req.params.slug);

  if (!slug) {
    throw new AppError("Product slug is required.", "INVALID_SLUG", 400);
  }

  const data = await listProductReviews(slug, {
    offset: Number(req.query.offset) || 0,
    limit: Number(req.query.limit) || undefined,
  });

  return res.status(200).json(successResponse("Reviews fetched.", data));
};

export const getReviewStatusController = async (
  req: Request,
  res: Response,
) => {
  const slug = first(req.params.slug);

  if (!slug) {
    throw new AppError("Product slug is required.", "INVALID_SLUG", 400);
  }

  const data = await getReviewStatus(slug, req.user?.userId ?? null);
  return res.status(200).json(successResponse("Review status fetched.", data));
};

export const createProductReviewController = async (
  req: Request,
  res: Response,
) => {
  const userId = req.user?.userId;
  if (!userId) {
    throw new AppError("Unauthorized.", "UNAUTHORIZED", 401);
  }

  const slug = first(req.params.slug);
  if (!slug) {
    throw new AppError("Product slug is required.", "INVALID_SLUG", 400);
  }

  const data = await createProductReview(userId, slug, {
    rating: req.body?.rating,
    title: req.body?.title,
    comment: req.body?.comment,
  });

  return res.status(201).json(successResponse("Review saved.", data));
};

export const getMyHelpfulVotesController = async (
  req: Request,
  res: Response,
) => {
  const userId = req.user?.userId;
  if (!userId) {
    throw new AppError("Unauthorized.", "UNAUTHORIZED", 401);
  }

  const idsRaw = first(req.query.ids) ?? "";
  const ids = idsRaw
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);
  const data = await getMyHelpfulVotes(userId, ids);
  return res
    .status(200)
    .json(successResponse("Helpful votes fetched.", data));
};

export const markReviewHelpfulController = async (
  req: Request,
  res: Response,
) => {
  const userId = req.user?.userId;
  if (!userId) {
    throw new AppError("Unauthorized.", "UNAUTHORIZED", 401);
  }

  const reviewId = first(req.params.reviewId);
  if (!reviewId) {
    throw new AppError("Review id is required.", "INVALID_REVIEW_ID", 400);
  }

  const data = await markReviewHelpful(reviewId, userId);
  return res.status(200).json(successResponse("Thanks for your feedback.", data));
};
