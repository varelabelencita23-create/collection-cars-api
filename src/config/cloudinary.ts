import { v2 as cloudinary } from "cloudinary";

export const connectCloudinary = (): void => {
  const { CLOUD_NAME, CLOUD_API_KEY, CLOUD_API_SECRET } = process.env;

  if (!CLOUD_NAME || !CLOUD_API_KEY || !CLOUD_API_SECRET) {
    throw new Error("Cloudinary environment variables are missing");
  }

  cloudinary.config({
    cloud_name: CLOUD_NAME,
    api_key: CLOUD_API_KEY,
    api_secret: CLOUD_API_SECRET,
  });

  console.log("Cloudinary configured");
};

export const uploadToCloudinary = (buffer: Buffer, folder: string): Promise<string> => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder, resource_type: "image" },
      (error, result) => {
        if (error) return reject(error);
        if (!result) return reject(new Error("Cloudinary upload failed"));
        resolve(result.secure_url);
      }
    );
    stream.end(buffer);
  });
};

/**
 * Extracts the Cloudinary public_id from a secure URL so it can be deleted.
 * Returns null if the URL is not a Cloudinary URL (e.g. a Google avatar).
 * Example: "https://res.cloudinary.com/demo/image/upload/v123/avatars/abc.jpg"
 *          → "avatars/abc"
 */
export const getCloudinaryPublicId = (url: string): string | null => {
  if (!url.includes("res.cloudinary.com")) return null;
  const parts = url.split("/upload/");
  if (parts.length < 2) return null;
  const withoutVersion = parts[1].replace(/^v\d+\//, "");
  return withoutVersion.replace(/\.[^/.]+$/, "");
};

/** Deletes an image from Cloudinary by its secure_url. No-op for non-Cloudinary URLs. */
export const deleteFromCloudinary = async (url: string): Promise<void> => {
  const publicId = getCloudinaryPublicId(url);
  if (publicId) await cloudinary.uploader.destroy(publicId);
};

export default cloudinary;
