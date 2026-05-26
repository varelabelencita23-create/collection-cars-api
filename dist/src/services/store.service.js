"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteStorePromoImage = exports.setStorePromoImage = exports.updateMyStore = exports.getMyStore = exports.getStoreById = exports.getAllStores = void 0;
const User_model_1 = __importStar(require("../models/User.model"));
const Product_model_1 = __importDefault(require("../models/Product.model"));
const cloudinary_1 = require("../config/cloudinary");
/** Returns all active, non-paused sellers with public store fields + computed hasActivePromo. */
const getAllStores = async () => {
    const stores = await User_model_1.default.find({ role: { $in: User_model_1.VENDOR_ROLES }, isActive: true, sellerStatus: { $ne: "paused" } })
        .select("_id name avatar storeInfo createdAt")
        .lean();
    return stores.map(s => ({
        ...s,
        hasActivePromo: !!(s.storeInfo?.promoImage),
    }));
};
exports.getAllStores = getAllStores;
/**
 * Returns a single seller's public profile and their active products.
 * Soft-migration: sets storeInfo.startDate to now for sellers approved before
 * this field was introduced (runs only once per seller, no-op afterwards).
 * @throws If the seller is not found
 */
const getStoreById = async (storeId) => {
    const store = await User_model_1.default.findOne({
        _id: storeId,
        role: { $in: User_model_1.VENDOR_ROLES },
        isActive: true,
        sellerStatus: { $ne: "paused" },
    }).select("_id name phone avatar storeInfo averageRating totalReviews createdAt");
    if (!store)
        throw new Error("Store not found");
    if (!store.storeInfo?.startDate) {
        await User_model_1.default.updateOne({ _id: storeId, "storeInfo.startDate": { $exists: false } }, { $set: { "storeInfo.startDate": new Date() } });
        if (store.storeInfo)
            store.storeInfo.startDate = new Date();
    }
    const products = await Product_model_1.default.find({ seller: storeId, isActive: true })
        .populate("brand", "name iconUrl")
        .populate("seller", "name avatar storeInfo")
        .sort({ createdAt: -1 });
    return { store, products };
};
exports.getStoreById = getStoreById;
/**
 * Returns the seller's store-related fields (storeInfo, avatar, sellerStatus).
 * Soft-migration: sets storeInfo.startDate to now for sellers approved before
 * this field was introduced (runs only once per seller, no-op afterwards).
 * @throws If the user is not found
 */
const getMyStore = async (userId) => {
    const user = await User_model_1.default.findById(userId).select("name email avatar storeInfo sellerStatus");
    if (!user)
        throw new Error("User not found");
    if (!user.storeInfo?.startDate) {
        await User_model_1.default.updateOne({ _id: userId, "storeInfo.startDate": { $exists: false } }, { $set: { "storeInfo.startDate": new Date() } });
        if (user.storeInfo)
            user.storeInfo.startDate = new Date();
    }
    return user;
};
exports.getMyStore = getMyStore;
/**
 * Updates the seller's storeInfo using dot-notation field merging.
 * Uploads a new banner image to Cloudinary if a file is provided.
 * Empty string values are ignored to allow partial updates.
 * @throws If the user is not found
 */
const updateMyStore = async (userId, data, bannerFile) => {
    const updateFields = {};
    for (const [key, value] of Object.entries(data)) {
        if (value !== undefined && value !== "") {
            updateFields[`storeInfo.${key}`] = value;
        }
    }
    if (bannerFile) {
        updateFields["storeInfo.bannerImage"] = await (0, cloudinary_1.uploadToCloudinary)(bannerFile.buffer, "store-banners");
    }
    const user = await User_model_1.default.findByIdAndUpdate(userId, { $set: updateFields }, { new: true }).select("name email avatar storeInfo sellerStatus");
    if (!user)
        throw new Error("User not found");
    return user.storeInfo;
};
exports.updateMyStore = updateMyStore;
const PROMO_LIMIT = 10;
/**
 * Sets a promotional image for a store (admin only).
 * Validates the 10-store limit. Replaces existing image if present.
 * @throws "Store not found" | "Maximum 10 stores with promo image already reached"
 */
const setStorePromoImage = async (storeId, imageFile) => {
    const store = await User_model_1.default.findOne({ _id: storeId, role: { $in: User_model_1.VENDOR_ROLES } }).select("storeInfo.promoImage");
    if (!store)
        throw new Error("Store not found");
    if (!store.storeInfo?.promoImage) {
        const count = await User_model_1.default.countDocuments({
            role: { $in: User_model_1.VENDOR_ROLES },
            "storeInfo.promoImage": { $exists: true, $nin: [null, ""] },
        });
        if (count >= PROMO_LIMIT)
            throw new Error(`Maximum ${PROMO_LIMIT} stores with promo image already reached`);
    }
    else {
        await (0, cloudinary_1.deleteFromCloudinary)(store.storeInfo.promoImage);
    }
    const url = await (0, cloudinary_1.uploadToCloudinary)(imageFile.buffer, "store-promos");
    await User_model_1.default.updateOne({ _id: storeId }, { $set: { "storeInfo.promoImage": url } });
    return url;
};
exports.setStorePromoImage = setStorePromoImage;
/**
 * Deletes the promotional image of a store (admin only).
 * @throws "Store not found" | "No promo image to delete"
 */
const deleteStorePromoImage = async (storeId) => {
    const store = await User_model_1.default.findOne({ _id: storeId, role: { $in: User_model_1.VENDOR_ROLES } }).select("storeInfo.promoImage");
    if (!store)
        throw new Error("Store not found");
    if (!store.storeInfo?.promoImage)
        throw new Error("No promo image to delete");
    await (0, cloudinary_1.deleteFromCloudinary)(store.storeInfo.promoImage);
    await User_model_1.default.updateOne({ _id: storeId }, { $unset: { "storeInfo.promoImage": "" } });
};
exports.deleteStorePromoImage = deleteStorePromoImage;
//# sourceMappingURL=store.service.js.map