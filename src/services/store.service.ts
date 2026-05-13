import User from "../models/User.model";
import Product from "../models/Product.model";
import { uploadToCloudinary } from "../config/cloudinary";

/** Returns all active sellers with public store fields. */
export const getAllStores = async () => {
  return User.find({ role: "seller", isActive: true }).select(
    "_id name avatar storeInfo createdAt"
  );
};

/**
 * Returns a single seller's public profile and their active products.
 * Soft-migration: sets storeInfo.startDate to now for sellers approved before
 * this field was introduced (runs only once per seller, no-op afterwards).
 * @throws If the seller is not found
 */
export const getStoreById = async (storeId: string) => {
  const store = await User.findOne({
    _id: storeId,
    role: "seller",
    isActive: true,
  }).select("_id name avatar storeInfo createdAt");
  if (!store) throw new Error("Store not found");

  if (!store.storeInfo?.startDate) {
    await User.updateOne(
      { _id: storeId, "storeInfo.startDate": { $exists: false } },
      { $set: { "storeInfo.startDate": new Date() } }
    );
    if (store.storeInfo) store.storeInfo.startDate = new Date();
  }

  const products = await Product.find({ seller: storeId, isActive: true });
  return { store, products };
};

/**
 * Returns the seller's store-related fields (storeInfo, avatar, sellerStatus).
 * Soft-migration: sets storeInfo.startDate to now for sellers approved before
 * this field was introduced (runs only once per seller, no-op afterwards).
 * @throws If the user is not found
 */
export const getMyStore = async (userId: string) => {
  const user = await User.findById(userId).select(
    "name email avatar storeInfo sellerStatus"
  );
  if (!user) throw new Error("User not found");

  if (!user.storeInfo?.startDate) {
    await User.updateOne(
      { _id: userId, "storeInfo.startDate": { $exists: false } },
      { $set: { "storeInfo.startDate": new Date() } }
    );
    if (user.storeInfo) user.storeInfo.startDate = new Date();
  }

  return user;
};

/**
 * Updates the seller's storeInfo using dot-notation field merging.
 * Uploads a new banner image to Cloudinary if a file is provided.
 * Empty string values are ignored to allow partial updates.
 * @throws If the user is not found
 */
export const updateMyStore = async (
  userId: string,
  data: Partial<{
    storeName: string;
    description: string;
    whatsappNumber: string;
    instagramUrl: string;
    facebookUrl: string;
    catalogPdfUrl: string;
  }>,
  bannerFile?: Express.Multer.File
) => {
  const updateFields: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(data)) {
    if (value !== undefined && value !== "") {
      updateFields[`storeInfo.${key}`] = value;
    }
  }

  if (bannerFile) {
    updateFields["storeInfo.bannerImage"] = await uploadToCloudinary(
      bannerFile.buffer,
      "store-banners"
    );
  }

  const user = await User.findByIdAndUpdate(
    userId,
    { $set: updateFields },
    { new: true }
  ).select("name email avatar storeInfo sellerStatus");

  if (!user) throw new Error("User not found");
  return user.storeInfo;
};
