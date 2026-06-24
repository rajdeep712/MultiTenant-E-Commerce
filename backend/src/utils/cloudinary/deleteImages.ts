import { cloudinary } from "../../configs/cloudinary.js";
import { errorResponse } from "../apiResponse.js";

export async function deleteImages(publicIds: string[]) {
  try {
    await Promise.all(publicIds.map((id) => cloudinary.uploader.destroy(id)));
  } catch (error) {
    console.log(error);

    return errorResponse(
      "Could not delete images.",
      "CLOUDINARY_DELETE_FAILED",
      500,
    );
  }
}
