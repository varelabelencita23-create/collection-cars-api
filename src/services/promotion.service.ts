import Promotion from "../models/Promotion.model";
import { PromotionType } from "../models/Promotion.model";
import { uploadToCloudinary, deleteFromCloudinary } from "../config/cloudinary";

const MAX_OFFER_PROMOTIONS = 4;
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
  data: { type: PromotionType; order?: number; linkedStoreId?: string },
  imageFile: Express.Multer.File
) => {
  const limit = data.type === "new_store" ? MAX_STORE_PROMOTIONS : MAX_OFFER_PROMOTIONS;
  const activeCount = await Promotion.countDocuments({ type: data.type, isActive: true });
  if (activeCount >= limit) {
    throw new Error(
      `Maximum ${limit} active ${data.type === "new_store" ? "store" : "offer"} promotions allowed.`
    );
  }

  const imageUrl = await uploadToCloudinary(imageFile.buffer, "promotions");

  return Promotion.create({
    imageUrl,
    type: data.type,
    order: data.order ?? 0,
    ...(data.linkedStoreId && { linkedStoreId: data.linkedStoreId }),
  });
};

/**
 * Updates isActive and/or order for a promotion.
 * If re-activating, checks the 4-promotion limit first.
 * @throws If the promotion is not found or the active limit would be exceeded
 */
export const updatePromotion = async (
  id: string,
  data: { isActive?: boolean; order?: number }
) => {
  const promotion = await Promotion.findById(id);
  if (!promotion) throw new Error("Promotion not found");

  if (data.isActive === true && !promotion.isActive) {
    const limit = promotion.type === "new_store" ? MAX_STORE_PROMOTIONS : MAX_OFFER_PROMOTIONS;
    const activeCount = await Promotion.countDocuments({ type: promotion.type, isActive: true });
    if (activeCount >= limit) {
      throw new Error(
        `Maximum ${limit} active ${promotion.type === "new_store" ? "store" : "offer"} promotions allowed.`
      );
    }
  }

  return Promotion.findByIdAndUpdate(id, data, { new: true, runValidators: true });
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
