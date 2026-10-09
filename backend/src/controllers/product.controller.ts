import { Request, Response } from "express";
import { createProductSchema } from "../utils/productSchema.js";
import { createProduct } from "../services/product.service.js";
import { errorResponse } from "../utils/apiResponse.js";
import { formatZodErrors } from "../utils/formatZodErrors.js";

export const createProductController = async (req: Request, res: Response) => {
  const userId = req.user?.userId;
  const store = req.store;

  if (!userId) {
    return res
      .status(401)
      .json(errorResponse("Unauthorized.", "UNAUTHORIZED", 401));
  }

  if (!store) {
    return res
      .status(403)
      .json(errorResponse("No store found.", "STORE_NOT_FOUND", 403));
  }

  // Parse productData from multipart form
  let productData: Record<string, unknown>;
  try {
    productData = JSON.parse(req.body.productData);
  } catch {
    return res
      .status(400)
      .json(
        errorResponse(
          "Invalid product data JSON.",
          "INVALID_JSON",
          400,
        ),
      );
  }

  // Zod validation
  const parsed = createProductSchema.safeParse(productData);
  if (!parsed.success) {
    return res.status(400).json(
      errorResponse("Validation failed.", "VALIDATION_ERROR", 400, {
        errors: formatZodErrors(parsed.error),
      }),
    );
  }

  // Organise files by variant index from field names (images_0, images_1, ...)
  const files = req.files as Express.Multer.File[] | undefined;
  const variants = parsed.data.hasVariants
    ? parsed.data.variants || []
    : parsed.data.singleVariant
      ? [parsed.data.singleVariant]
      : [];

  const filesByVariant: Express.Multer.File[][] = variants.map(() => []);

  if (files) {
    for (const file of files) {
      // fieldname format: images_{variantIndex}
      const match = file.fieldname.match(/^images_(\d+)$/);
      if (match) {
        const vi = parseInt(match[1], 10);
        if (vi >= 0 && vi < filesByVariant.length) {
          filesByVariant[vi].push(file);
        }
      }
    }
  }

  const result = await createProduct(store.id, parsed.data, filesByVariant);
  return res.status(result.statusCode).json(result);
};
