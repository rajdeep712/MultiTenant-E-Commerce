import { v2 as cloudinary } from "cloudinary";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,

  api_key: process.env.CLOUDINARY_API_KEY,

  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// console.log("Cloudinary env check:", {
//   cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
//   api_key_exists: process.env.CLOUDINARY_API_KEY,
//   api_secret_exists: process.env.CLOUDINARY_API_SECRET,
// });

// const result = await new Promise((resolve, reject) => {
//   cloudinary.uploader.upload_stream(
//     { folder: "test-connection", resource_type: "image" },
//     (error, result) => {
//       if (error || !result) reject(error);
//       else resolve(result);
//     },
//   ).end(Buffer.from("R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7", "base64"));
// });

// console.log("Upload OK:", result);


export { cloudinary };
