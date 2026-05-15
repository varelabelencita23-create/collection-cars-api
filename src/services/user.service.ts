import User from "../models/User.model";
import { uploadToCloudinary, deleteFromCloudinary } from "../config/cloudinary";

export const getSellers = async () => {
  return User.find({ role: "seller" }).select(
    "name email storeInfo.storeName isActive createdAt"
  );
};

/**
 * Toggles isActive for any user (buyer, seller, or admin).
 * Does NOT change sellerStatus — use pauseSeller for seller-specific suspension
 * that must also update sellerStatus to "paused".
 */
export const toggleSuspend = async (id: string) => {
  const user = await User.findById(id);
  if (!user) throw new Error("User not found");
  user.isActive = !user.isActive;
  await user.save();
  return user;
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
 * Updates the authenticated user's name and/or avatar.
 * If a new avatar file is provided and the user already had one stored in
 * Cloudinary, the old image is deleted before uploading the new one.
 * Returns the updated user without the password field.
 */
export const updateProfile = async (
  userId: string,
  data: { name?: string; phone?: string },
  avatarFile?: Express.Multer.File
) => {
  const user = await User.findById(userId);
  if (!user) throw new Error("User not found");

  if (data.name?.trim()) {
    user.name = data.name.trim();
  }

  if (data.phone !== undefined) {
    user.phone = data.phone.trim() || undefined;
  }

  if (avatarFile) {
    if (user.avatar) {
      await deleteFromCloudinary(user.avatar);
    }
    user.avatar = await uploadToCloudinary(avatarFile.buffer, "avatars");
  }

  await user.save();

  // password has select:false so it was never loaded — safe to return directly
  return user;
};
