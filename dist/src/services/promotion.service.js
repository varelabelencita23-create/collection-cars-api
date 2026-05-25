"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deletePromotion = exports.deletePromotionsByStore = exports.getPromotionsByStore = exports.updatePromotion = exports.createPromotion = exports.getAllPromotions = exports.getPromotions = void 0;
const Promotion_model_1 = __importDefault(require("../models/Promotion.model"));
const cloudinary_1 = require("../config/cloudinary");
const MAX_OFFER_PROMOTIONS = 10;
const MAX_STORE_PROMOTIONS = 10;
const POPULATE_STORE = {
    path: "linkedStoreId",
    select: "storeInfo.storeName storeInfo.bannerImage storeInfo.whatsappNumber storeInfo.startDate",
};
/** Returns all active promotions sorted by order ascending (for public/home use). */
const getPromotions = async () => {
    return Promotion_model_1.default.find({ isActive: true })
        .sort({ order: 1 })
        .populate(POPULATE_STORE);
};
exports.getPromotions = getPromotions;
/** Returns ALL promotions (active and inactive) for admin management. */
const getAllPromotions = async (type) => {
    const query = {};
    if (type)
        query.type = type;
    return Promotion_model_1.default.find(query)
        .sort({ order: 1, createdAt: -1 })
        .populate(POPULATE_STORE);
};
exports.getAllPromotions = getAllPromotions;
/**
 * Uploads the image to Cloudinary and creates a promotion.
 * @throws If the type-specific active limit is reached or no image is provided
 */
const createPromotion = async (data, imageFile) => {
    if (!data.isDefault) {
        const limit = data.type === "new_store" ? MAX_STORE_PROMOTIONS : MAX_OFFER_PROMOTIONS;
        const activeCount = await Promotion_model_1.default.countDocuments({ type: data.type, isActive: true, isDefault: { $ne: true } });
        if (activeCount >= limit) {
            throw new Error(`Maximum ${limit} active ${data.type === "new_store" ? "store" : "offer"} promotions allowed.`);
        }
    }
    const imageUrl = await (0, cloudinary_1.uploadToCloudinary)(imageFile.buffer, "promotions");
    const created = await Promotion_model_1.default.create({
        imageUrl,
        type: data.type,
        isDefault: data.isDefault ?? false,
        order: data.order ?? 0,
        ...(data.linkedStoreId && { linkedStoreId: data.linkedStoreId }),
    });
    return Promotion_model_1.default.findById(created._id).populate(POPULATE_STORE);
};
exports.createPromotion = createPromotion;
/**
 * Updates isActive and/or order for a promotion.
 * If re-activating, checks the 4-promotion limit first.
 * @throws If the promotion is not found or the active limit would be exceeded
 */
const updatePromotion = async (id, data) => {
    const promotion = await Promotion_model_1.default.findById(id);
    if (!promotion)
        throw new Error("Promotion not found");
    if (data.isActive === true && !promotion.isActive && !promotion.isDefault) {
        const limit = promotion.type === "new_store" ? MAX_STORE_PROMOTIONS : MAX_OFFER_PROMOTIONS;
        const activeCount = await Promotion_model_1.default.countDocuments({ type: promotion.type, isActive: true, isDefault: { $ne: true } });
        if (activeCount >= limit) {
            throw new Error(`Maximum ${limit} active ${promotion.type === "new_store" ? "store" : "offer"} promotions allowed.`);
        }
    }
    return Promotion_model_1.default.findByIdAndUpdate(id, data, { new: true, runValidators: true });
};
exports.updatePromotion = updatePromotion;
/** Returns active promotions linked to a specific store (for public store pages). */
const getPromotionsByStore = async (storeId) => {
    return Promotion_model_1.default.find({ linkedStoreId: storeId, isActive: true })
        .sort({ order: 1 })
        .populate(POPULATE_STORE);
};
exports.getPromotionsByStore = getPromotionsByStore;
/**
 * Deletes all promotions linked to a store (by linkedStoreId), including their Cloudinary images.
 * Returns the count of deleted promotions.
 */
const deletePromotionsByStore = async (storeId) => {
    const promotions = await Promotion_model_1.default.find({ linkedStoreId: storeId });
    for (const promo of promotions) {
        await (0, cloudinary_1.deleteFromCloudinary)(promo.imageUrl);
        await promo.deleteOne();
    }
    return promotions.length;
};
exports.deletePromotionsByStore = deletePromotionsByStore;
/**
 * Deletes the image from Cloudinary and removes the promotion document.
 * @throws If the promotion is not found
 */
const deletePromotion = async (id) => {
    const promotion = await Promotion_model_1.default.findById(id);
    if (!promotion)
        throw new Error("Promotion not found");
    await (0, cloudinary_1.deleteFromCloudinary)(promotion.imageUrl);
    await promotion.deleteOne();
    return promotion;
};
exports.deletePromotion = deletePromotion;
//# sourceMappingURL=promotion.service.js.map