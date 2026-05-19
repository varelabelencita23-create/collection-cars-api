"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteFromCloudinary = exports.getCloudinaryPublicId = exports.uploadToCloudinary = exports.connectCloudinary = void 0;
const cloudinary_1 = require("cloudinary");
const connectCloudinary = () => {
    const { CLOUD_NAME, CLOUD_API_KEY, CLOUD_API_SECRET } = process.env;
    if (!CLOUD_NAME || !CLOUD_API_KEY || !CLOUD_API_SECRET) {
        throw new Error("Cloudinary environment variables are missing");
    }
    cloudinary_1.v2.config({
        cloud_name: CLOUD_NAME,
        api_key: CLOUD_API_KEY,
        api_secret: CLOUD_API_SECRET,
    });
    console.log("Cloudinary configured");
};
exports.connectCloudinary = connectCloudinary;
const uploadToCloudinary = (buffer, folder) => {
    return new Promise((resolve, reject) => {
        const stream = cloudinary_1.v2.uploader.upload_stream({ folder, resource_type: "image" }, (error, result) => {
            if (error)
                return reject(error);
            if (!result)
                return reject(new Error("Cloudinary upload failed"));
            resolve(result.secure_url);
        });
        stream.end(buffer);
    });
};
exports.uploadToCloudinary = uploadToCloudinary;
/**
 * Extracts the Cloudinary public_id from a secure URL so it can be deleted.
 * Returns null if the URL is not a Cloudinary URL (e.g. a Google avatar).
 * Example: "https://res.cloudinary.com/demo/image/upload/v123/avatars/abc.jpg"
 *          → "avatars/abc"
 */
const getCloudinaryPublicId = (url) => {
    if (!url.includes("res.cloudinary.com"))
        return null;
    const parts = url.split("/upload/");
    if (parts.length < 2)
        return null;
    const withoutVersion = parts[1].replace(/^v\d+\//, "");
    return withoutVersion.replace(/\.[^/.]+$/, "");
};
exports.getCloudinaryPublicId = getCloudinaryPublicId;
/** Deletes an image from Cloudinary by its secure_url. No-op for non-Cloudinary URLs. */
const deleteFromCloudinary = async (url) => {
    const publicId = (0, exports.getCloudinaryPublicId)(url);
    if (publicId)
        await cloudinary_1.v2.uploader.destroy(publicId);
};
exports.deleteFromCloudinary = deleteFromCloudinary;
exports.default = cloudinary_1.v2;
//# sourceMappingURL=cloudinary.js.map