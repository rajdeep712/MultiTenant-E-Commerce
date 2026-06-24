import { cloudinary } from "../../configs/cloudinary.js";
import { errorResponse } from "../apiResponse.js";

export async function deleteImage(publicId: string) {
  try {
    return cloudinary.uploader.destroy(publicId);
  } catch (err) {
    console.log(err);

    return errorResponse(
      "Could not delete Image.",
      "CLOUDINARY_DELETE_FAILED",
      500,
    );
  }
}
