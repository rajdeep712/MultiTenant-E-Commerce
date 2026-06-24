import sharp from "sharp";

import { cloudinary } from "../../configs/cloudinary.js";
import { AppError } from "../appError.js";

export async function uploadImage(
  buffer: Buffer,
  folder: string,
): Promise<{
  url: string;
  publicId: string;
}> {
  const compressed = await sharp(buffer)
    .resize({
      width: 1600,
      withoutEnlargement: true,
    })
    .webp({
      quality: 90,
    })
    .jpeg({
      quality: 90,
    })
    .png({
      quality: 90,
    })
    .toBuffer();

  return new Promise((resolve, reject) => {
    cloudinary.uploader
      .upload_stream(
        {
          folder,

          resource_type: "image",
        },

        (error, result) => {
          if (error || !result) {
            reject(
              new AppError(
                "Failed to upload document.",
                "CLOUDINARY_UPLOAD_FAILED",
                500,
              ),
            );

            return;
          }

          resolve({
            url: result.secure_url,

            publicId: result.public_id,
          });
        },
      )
      .end(compressed);
  });
}
