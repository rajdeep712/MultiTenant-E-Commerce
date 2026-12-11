import { Request, Response } from "express";
import {
  createBulkImport,
  getBulkImport,
  listBulkImports,
} from "../services/bulkImport.service.js";
import { errorResponse, successResponse } from "../utils/apiResponse.js";
import { AppError } from "../utils/appError.js";

type UploadedFiles =
  | Express.Multer.File[]
  | Record<string, Express.Multer.File[]>
  | undefined;

const pickFile = (files: UploadedFiles, fieldname: string) => {
  if (!files) return undefined;
  if (Array.isArray(files)) {
    return files.find((file) => file.fieldname === fieldname);
  }
  return files[fieldname]?.[0];
};

export const uploadBulkImportController = async (
  req: Request,
  res: Response,
) => {
  const store = req.store;
  if (!store) {
    return res
      .status(403)
      .json(errorResponse("No store found.", "STORE_NOT_FOUND", 403));
  }

  const files = req.files as UploadedFiles;
  const csv = pickFile(files, "csv");
  const imagesZip = pickFile(files, "imagesZip");

  if (!csv?.buffer?.length) {
    return res
      .status(400)
      .json(
        errorResponse(
          "Choose a CSV file with your products.",
          "CSV_REQUIRED",
          400,
        ),
      );
  }

  try {
    const record = await createBulkImport({
      storeId: store.id,
      userId: req.user?.userId,
      csv: { name: csv.originalname, buffer: csv.buffer },
      imagesZip: imagesZip?.buffer?.length
        ? { name: imagesZip.originalname, buffer: imagesZip.buffer }
        : undefined,
    });

    return res
      .status(202)
      .json(
        successResponse(
          "Upload received. The import runs in the background.",
          record,
          202,
        ),
      );
  } catch (error) {
    if (error instanceof AppError) {
      return res
        .status(error.statusCode)
        .json(errorResponse(error.message, error.errorCode, error.statusCode));
    }

    throw error;
  }
};

export const listBulkImportsController = async (req: Request, res: Response) => {
  const store = req.store;
  if (!store) {
    return res
      .status(403)
      .json(errorResponse("No store found.", "STORE_NOT_FOUND", 403));
  }

  const limit = Number(req.query.limit) || 10;
  const data = await listBulkImports(store.id, limit);

  return res.status(200).json(successResponse("Imports fetched.", data));
};

export const getBulkImportController = async (req: Request, res: Response) => {
  const store = req.store;
  if (!store) {
    return res
      .status(403)
      .json(errorResponse("No store found.", "STORE_NOT_FOUND", 403));
  }

  const data = await getBulkImport(store.id, req.params.id as string);

  if (!data) {
    return res
      .status(404)
      .json(errorResponse("Import not found.", "IMPORT_NOT_FOUND", 404));
  }

  return res.status(200).json(successResponse("Import fetched.", data));
};
