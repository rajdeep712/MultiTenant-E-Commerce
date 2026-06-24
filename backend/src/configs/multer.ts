import multer from "multer";
import { AppError } from "../utils/appError.js";

export const upload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: 1024 * 1024, // 1 MB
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
