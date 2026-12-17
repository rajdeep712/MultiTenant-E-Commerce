import { Request, Response } from "express";
import {
  getStorefrontAnnouncements,
  updateStorefrontAnnouncement,
} from "../services/announcement.service.js";
import { updateAnnouncementSchema } from "../utils/announcementSchema.js";
import { errorResponse, successResponse } from "../utils/apiResponse.js";
import { formatZodErrors } from "../utils/formatZodErrors.js";

const noStore = (res: Response) =>
  res
    .status(403)
    .json(errorResponse("No store found.", "STORE_NOT_FOUND", 403));

export const getAnnouncementsController = async (
  req: Request,
  res: Response,
) => {
  const store = req.store;
  if (!store) return noStore(res);

  const data = await getStorefrontAnnouncements(store.id);
  return res.status(200).json(successResponse("Announcements fetched.", data));
};

export const updateAnnouncementController = async (
  req: Request,
  res: Response,
) => {
  const store = req.store;
  if (!store) return noStore(res);

  const parsed = updateAnnouncementSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json(
      errorResponse("Validation failed.", "VALIDATION_ERROR", 400, {
        errors: formatZodErrors(parsed.error),
      }),
    );
  }

  const data = await updateStorefrontAnnouncement(
    store.id,
    String(req.params.announcementId),
    parsed.data,
  );
  return res.status(200).json(successResponse("Announcement updated.", data));
};
