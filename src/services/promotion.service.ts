import Promotion from "../models/Promotion.model";
import { PromotionType } from "../models/Promotion.model";
import { uploadToCloudinary, deleteFromCloudinary } from "../config/cloudinary";

const MAX_ACTIVE_PROMOTIONS = 4;

/** Returns all active promotions sorted by order ascending. Populates linkedStoreId for new_store promotions. */
export const getPromotions = async () => {
  return Promotion.find({ isActive: true })
    .sort({ order: 1 })
    .populate({
      path: "linkedStoreId",
      select: "storeInfo.storeName storeInfo.bannerImage storeInfo.whatsappNumber storeInfo.startDate",
    });
};

/**
 * Uploads the image to Cloudinary and creates a promotion.
 * @throws If there are already 4 active promotions or no image file is provided
 */
export const createPromotion = async (
  data: { type: PromotionType; order?: number; linkedStoreId?: string },
  imageFile: Express.Multer.File
) => {
  const activeCount = await Promotion.countDocuments({ isActive: true });
  if (activeCount >= MAX_ACTIVE_PROMOTIONS) {
    throw new Error(
      `Maximum ${MAX_ACTIVE_PROMOTIONS} active promotions allowed. Deactivate one before adding a new one.`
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
    const activeCount = await Promotion.countDocuments({ isActive: true });
    if (activeCount >= MAX_ACTIVE_PROMOTIONS) {
      throw new Error(
        `Maximum ${MAX_ACTIVE_PROMOTIONS} active promotions allowed. Deactivate one before activating another.`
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
