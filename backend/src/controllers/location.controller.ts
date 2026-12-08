import { Request, Response } from "express";

import {
  autocompleteLocation,
  reverseGeocodeLocation,
} from "../services/location.service.js";
import { successResponse } from "../utils/apiResponse.js";
import { AppError } from "../utils/appError.js";

export const locationAutocompleteController = async (
  req: Request,
  res: Response,
) => {
  const query = typeof req.query.q === "string" ? req.query.q.trim() : "";

  if (query.length < 3) {
    throw new AppError(
      "Enter at least 3 characters to search for an address.",
      "QUERY_TOO_SHORT",
      400,
    );
  }

  if (query.length > 200) {
    throw new AppError(
      "Search query is too long.",
      "QUERY_TOO_LONG",
      400,
    );
  }

  const results = await autocompleteLocation(query);
  return res
    .status(200)
    .json(successResponse("Location suggestions fetched.", results));
};

export const locationReverseController = async (
  req: Request,
  res: Response,
) => {
  const latitude = Number(req.query.lat);
  const longitude = Number(req.query.lon);

  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    throw new AppError(
      "Valid latitude and longitude are required.",
      "INVALID_COORDINATES",
      400,
    );
  }

  const result = await reverseGeocodeLocation(latitude, longitude);
  return res
    .status(200)
    .json(successResponse("Address fetched for location.", result));
};
