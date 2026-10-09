import multer from "multer";
import { AppError } from "../utils/appError.js";

export const productUpload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB
    files: 25, // max 25 images total
  },

  fileFilter: (_req, file, cb) => {
    const allowed = ["image/jpeg", "image/png", "image/webp"];

    if (!allowed.includes(file.mimetype)) {
      return cb(
        new AppError(
          "Only JPEG, PNG and WEBP images are allowed.",
          "INVALID_FILE_TYPE",
          400,
        ),
      );
    }

    cb(null, true);
  },
});
