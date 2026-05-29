import User from "../models/User.model";
import Product from "../models/Product.model";
import { uploadToCloudinary, deleteFromCloudinary } from "../config/cloudinary";
import { sanitizeUser } from "./auth.service";

export const getSellers = async () => {
  return User.find({ role: "seller" }).select(
    "name email storeInfo.storeName storeInfo.promoImage isActive sellerStatus createdAt"
  );
};

export const getAdmins = async () => {
  return User.find({ role: "admin" }).select(
    "name email isActive createdAt"
  );
};

/**
 * Returns the total count of registered buyers directly from MongoDB.
 * Uses countDocuments for maximum efficiency â€” no documents are loaded.
 */
export const getBuyerCount = async (): Promise<number> => {
  return User.countDocuments({ role: "buyer" });
};

/**
 * Toggles isActive for any user (buyer, seller, or admin).
 * For sellers, also syncs sellerStatus: "paused" when suspending, "approved" when reactivating,
 * so that getAllStores and getProducts filters remain consistent.
 */
export const toggleSuspend = async (id: string) => {
  const user = await User.findById(id);
  if (!user) throw new Error("User not found");

  const becomingInactive = user.isActive;
  const update: Record<string, unknown> = { isActive: !user.isActive };

  if (user.role === "seller") {
    update.sellerStatus = becomingInactive ? "paused" : "approved";
  }

  const updated = await User.findByIdAndUpdate(id, update, { new: true }).select("-password");
  if (!updated) throw new Error("User not found");
  return updated;
};

/**
 * Pauses an active seller: sets sellerStatus to "paused" and isActive to false.
 * The frontend should use sellerStatus === "paused" to show an account-paused message.
 * @throws If the user is not found or is not a seller
 */
export const pauseSeller = async (id: string) => {
  const user = await User.findById(id);
  if (!user) throw new Error("User not found");
  if (user.role !== "seller") throw new Error("User is not a seller");

  return User.findByIdAndUpdate(
    id,
    { sellerStatus: "paused", isActive: false },
    { new: true }
  ).select("-password");
};

/**
 * Reactivates a paused seller: restores sellerStatus to "approved" and isActive to true.
 * @throws If the user is not found or their sellerStatus is not "paused"
 */
export const reactivateSeller = async (id: string) => {
  const user = await User.findById(id);
  if (!user) throw new Error("User not found");
  if (user.sellerStatus !== "paused") throw new Error("Seller is not paused");

  return User.findByIdAndUpdate(
    id,
    { sellerStatus: "approved", isActive: true },
    { new: true }
  ).select("-password");
};

/**
 * Soft-deletes a user: sets isActive to false and, if a seller, sets sellerStatus to "paused"
 * so their store and products are hidden immediately.
 * Cascades to products for vendor accounts so products can't be fetched directly by ID.
 * @throws If the user is not found
 */
export const deleteUser = async (id: string) => {
  const user = await User.findById(id);
  if (!user) throw new Error("User not found");

  const update: Record<string, unknown> = { isActive: false };
  if (user.role === "seller") update.sellerStatus = "paused";

  const updated = await User.findByIdAndUpdate(id, update, { new: true }).select("-password");
  if (!updated) throw new Error("User not found");

  // Cascade: soft-delete all products owned by this vendor so they can't be fetched individually
  if (user.role === "seller" || user.role === "admin") {
    await Product.updateMany(
      { seller: id, isActive: true },
      { isActive: false, pausedBySystem: false }
    );
  }

  return updated;
};

/**
 * Degrades a seller back to buyer: clears role, sellerStatus, and storeInfo.
 * The user keeps their account and purchase history but loses seller privileges.
 * @throws If the user is not found or is not a seller
 */
export const degradeSeller = async (id: string) => {
  const user = await User.findById(id);
  if (!user) throw new Error("User not found");
  if (user.role !== "seller") throw new Error("User is not a seller");

  return User.findByIdAndUpdate(
    id,
    {
      $set: { role: "buyer", sellerStatus: "none" },
      $unset: { storeInfo: "" },
    },
    { new: true }
  ).select("-password");
};

/**
 * Updates the authenticated user's profile fields.
 * Accepts name, email, phone, whatsappNumber (storeInfo.whatsappNumber), and avatar.
 * Deletes the previous Cloudinary avatar before uploading the new one.
 * Uses dot-notation $set to update storeInfo subdoc without clobbering other fields.
 */
export const updateProfile = async (
  userId: string,
  data: { name?: string; phone?: string; email?: string; whatsappNumber?: string; removeAvatar?: boolean },
  avatarFile?: Express.Multer.File
) => {
  const user = await User.findById(userId);
  if (!user) throw new Error("User not found");

  const setFields: Record<string, unknown> = {};
  const unsetFields: Record<string, unknown> = {};

  if (data.name?.trim()) setFields.name = data.name.trim();
  if (data.email?.trim()) setFields.email = data.email.trim().toLowerCase();
  if (data.phone?.trim()) setFields.phone = data.phone.trim();
  if (data.whatsappNumber?.trim()) setFields["storeInfo.whatsappNumber"] = data.whatsappNumber.trim();

  if (data.removeAvatar) {
    if (user.avatar) {
      try { await deleteFromCloudinary(user.avatar); } catch {}
    }
    unsetFields.avatar = "";
  } else if (avatarFile) {
    if (user.avatar) await deleteFromCloudinary(user.avatar);
    setFields.avatar = await uploadToCloudinary(avatarFile.buffer, "avatars");
  }

  const updateOp: Record<string, unknown> = {};
  if (Object.keys(setFields).length > 0) updateOp.$set = setFields;
  if (Object.keys(unsetFields).length > 0) updateOp.$unset = unsetFields;

  // Ensure there is at least one operation to avoid a Mongoose no-op
  if (!updateOp.$set && !updateOp.$unset) {
    const updated = await User.findById(userId).select("-password");
    if (!updated) throw new Error("User not found");
    return sanitizeUser(updated);
  }

  const updated = await User.findByIdAndUpdate(
    userId,
    updateOp,
    { new: true, runValidators: true }
  ).select("-password");

  if (!updated) throw new Error("User not found");
  return sanitizeUser(updated);
};



