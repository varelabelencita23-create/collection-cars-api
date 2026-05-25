import Promotion from "../models/Promotion.model";
import { PromotionType } from "../models/Promotion.model";
import { uploadToCloudinary, deleteFromCloudinary } from "../config/cloudinary";

const MAX_OFFER_PROMOTIONS = 10;
const MAX_STORE_PROMOTIONS = 10;

const POPULATE_STORE = {
  path: "linkedStoreId",
  select: "storeInfo.storeName storeInfo.bannerImage storeInfo.whatsappNumber storeInfo.startDate",
};

/** Returns all active promotions sorted by order ascending (for public/home use). */
export const getPromotions = async () => {
  return Promotion.find({ isActive: true })
    .sort({ order: 1 })
    .populate(POPULATE_STORE);
};

/** Returns ALL promotions (active and inactive) for admin management. */
export const getAllPromotions = async (type?: string) => {
  const query: Record<string, unknown> = {};
  if (type) query.type = type;
  return Promotion.find(query)
    .sort({ order: 1, createdAt: -1 })
    .populate(POPULATE_STORE);
};

/**
 * Uploads the image to Cloudinary and creates a promotion.
 * @throws If the type-specific active limit is reached or no image is provided
 */
export const createPromotion = async (
  data: { type: PromotionType; order?: number; linkedStoreId?: string; isDefault?: boolean },
  imageFile: Express.Multer.File
) => {
  if (!data.isDefault) {
    const limit = data.type === "new_store" ? MAX_STORE_PROMOTIONS : MAX_OFFER_PROMOTIONS;
    const activeCount = await Promotion.countDocuments({ type: data.type, isActive: true, isDefault: { $ne: true } });
    if (activeCount >= limit) {
      throw new Error(
        `Maximum ${limit} active ${data.type === "new_store" ? "store" : "offer"} promotions allowed.`
      );
    }
  }

  const imageUrl = await uploadToCloudinary(imageFile.buffer, "promotions");

  const created = await Promotion.create({
    imageUrl,
    type: data.type,
    isDefault: data.isDefault ?? false,
    order: data.order ?? 0,
    ...(data.linkedStoreId && { linkedStoreId: data.linkedStoreId }),
  });

  return Promotion.findById(created._id).populate(POPULATE_STORE);
};

/**
 * Updates isActive and/or order for a promotion.
 * If re-activating, checks the 4-promotion limit first.
 * @throws If the promotion is not found or the active limit would be exceeded
 */
export const updatePromotion = async (
  id: string,
  data: { isActive?: boolean; order?: number; isDefault?: boolean }
) => {
  const promotion = await Promotion.findById(id);
  if (!promotion) throw new Error("Promotion not found");

  if (data.isActive === true && !promotion.isActive && !promotion.isDefault) {
    const limit = promotion.type === "new_store" ? MAX_STORE_PROMOTIONS : MAX_OFFER_PROMOTIONS;
    const activeCount = await Promotion.countDocuments({ type: promotion.type, isActive: true, isDefault: { $ne: true } });
    if (activeCount >= limit) {
      throw new Error(
        `Maximum ${limit} active ${promotion.type === "new_store" ? "store" : "offer"} promotions allowed.`
      );
    }
  }

  return Promotion.findByIdAndUpdate(id, data, { new: true, runValidators: true });
};

/** Returns active promotions linked to a specific store (for public store pages). */
export const getPromotionsByStore = async (storeId: string) => {
  return Promotion.find({ linkedStoreId: storeId, isActive: true })
    .sort({ order: 1 })
    .populate(POPULATE_STORE);
};

/**
 * Deletes all promotions linked to a store (by linkedStoreId), including their Cloudinary images.
 * Returns the count of deleted promotions.
 */
export const deletePromotionsByStore = async (storeId: string): Promise<number> => {
  const promotions = await Promotion.find({ linkedStoreId: storeId });
  for (const promo of promotions) {
    await deleteFromCloudinary(promo.imageUrl);
    await promo.deleteOne();
  }
  return promotions.length;
};

/**
 * Deletes the image from Cloudinary and removes the promotion document.
 * @throws If the promotion is not found
 */
export const deletePromotion = async (id: string) => {
  const promotion = await Promotion.findById(id);
  if (!promotion) throw new Error("Promotion not found");

  await deleteFromCloudinary(promotion.imageUrl);
  await promotion.deleteOne();

  return promotion;
};
