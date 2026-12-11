import path from "path";
import multer from "multer";
import { AppError } from "../utils/appError.js";

const allowedFields = new Set(["csv", "imagesZip"]);

export const bulkImportUpload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: 50 * 1024 * 1024, // 50 MB ZIP. The CSV is checked again at 5 MB.
    files: 2,
  },

  fileFilter: (_req, file, cb) => {
    if (!allowedFields.has(file.fieldname)) {
      return cb(
        new AppError("Unexpected upload field.", "INVALID_FILE_FIELD", 400),
      );
    }

    const extension = path.extname(file.originalname).toLowerCase();

    if (file.fieldname === "csv" && extension !== ".csv") {
      return cb(
        new AppError("The product file must be a .csv file.", "INVALID_CSV", 400),
      );
    }

    if (file.fieldname === "imagesZip" && extension !== ".zip") {
      return cb(
        new AppError(
          "The images file must be a .zip file.",
          "INVALID_ZIP",
          400,
        ),
      );
    }

    cb(null, true);
  },
});
