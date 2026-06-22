import User, { VENDOR_ROLES } from "../models/User.model";
import Product from "../models/Product.model";
import { uploadToCloudinary, deleteFromCloudinary } from "../config/cloudinary";

export const getAllStores = async () => {
  const stores = await User.find({ role: { $in: VENDOR_ROLES }, isActive: true, sellerStatus: { $ne: "paused" } })
    .select("_id name avatar storeInfo createdAt")
    .lean();
  return stores.map(s => ({
    ...s,
    hasActivePromo: !!(s.storeInfo?.promoImage),
  }));
};


export const getStoreById = async (storeId: string) => {
  const store = await User.findOne({
    _id: storeId,
    role: { $in: VENDOR_ROLES },
    isActive: true,
    sellerStatus: { $ne: "paused" },
  }).select("_id name phone avatar storeInfo averageRating totalReviews createdAt");
  if (!store) throw new Error("Store not found");

  if (!store.storeInfo?.startDate) {
    await User.updateOne(
      { _id: storeId, "storeInfo.startDate": { $exists: false } },
      { $set: { "storeInfo.startDate": new Date() } }
    );
    if (store.storeInfo) store.storeInfo.startDate = new Date();
  }

  const products = await Product.find({
    seller: storeId,
    isActive: true,
    hidden: { $ne: true },
  })
    .populate("brand", "name iconUrl")
    .populate("seller", "name avatar storeInfo")
    .sort({ createdAt: -1 });
  return { store, products };
};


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

const PROMO_LIMIT = 10;


export const setStorePromoImage = async (
  storeId: string,
  imageFile: Express.Multer.File
) => {
  const store = await User.findOne({ _id: storeId, role: { $in: VENDOR_ROLES } }).select(
    "storeInfo.promoImage"
  );
  if (!store) throw new Error("Store not found");

  if (!store.storeInfo?.promoImage) {
    const count = await User.countDocuments({
      role: { $in: VENDOR_ROLES },
      "storeInfo.promoImage": { $exists: true, $nin: [null, ""] },
    });
    if (count >= PROMO_LIMIT)
      throw new Error(`Maximum ${PROMO_LIMIT} stores with promo image already reached`);
  } else {
    await deleteFromCloudinary(store.storeInfo.promoImage);
  }

  const url = await uploadToCloudinary(imageFile.buffer, "store-promos");
  await User.updateOne({ _id: storeId }, { $set: { "storeInfo.promoImage": url } });
  return url;
};


export const deleteStorePromoImage = async (storeId: string) => {
  const store = await User.findOne({ _id: storeId, role: { $in: VENDOR_ROLES } }).select(
    "storeInfo.promoImage"
  );
  if (!store) throw new Error("Store not found");
  if (!store.storeInfo?.promoImage) throw new Error("No promo image to delete");

  await deleteFromCloudinary(store.storeInfo.promoImage);
  await User.updateOne(
    { _id: storeId },
    { $unset: { "storeInfo.promoImage": "" } }
  );
};
