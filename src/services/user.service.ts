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


export const getBuyerCount = async (): Promise<number> => {
  return User.countDocuments({ role: "buyer" });
};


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


export const deleteUser = async (id: string) => {
  const user = await User.findById(id);
  if (!user) throw new Error("User not found");

  const update: Record<string, unknown> = { isActive: false };
  if (user.role === "seller") update.sellerStatus = "paused";

  const updated = await User.findByIdAndUpdate(id, update, { new: true }).select("-password");
  if (!updated) throw new Error("User not found");

  if (user.role === "seller" || user.role === "admin") {
    await Product.updateMany(
      { seller: id, isActive: true },
      { isActive: false, pausedBySystem: false }
    );
  }

  return updated;
};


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



