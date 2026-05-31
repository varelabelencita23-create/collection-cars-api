"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateProfile = exports.degradeSeller = exports.deleteUser = exports.reactivateSeller = exports.pauseSeller = exports.toggleSuspend = exports.getBuyerCount = exports.getAdmins = exports.getSellers = void 0;
const User_model_1 = __importDefault(require("../models/User.model"));
const Product_model_1 = __importDefault(require("../models/Product.model"));
const cloudinary_1 = require("../config/cloudinary");
const auth_service_1 = require("./auth.service");
const getSellers = async () => {
    return User_model_1.default.find({ role: "seller" }).select("name email storeInfo.storeName storeInfo.promoImage isActive sellerStatus createdAt");
};
exports.getSellers = getSellers;
const getAdmins = async () => {
    return User_model_1.default.find({ role: "admin" }).select("name email isActive createdAt");
};
exports.getAdmins = getAdmins;
/**
 * Returns the total count of registered buyers directly from MongoDB.
 * Uses countDocuments for maximum efficiency â€” no documents are loaded.
 */
const getBuyerCount = async () => {
    return User_model_1.default.countDocuments({ role: "buyer" });
};
exports.getBuyerCount = getBuyerCount;
/**
 * Toggles isActive for any user (buyer, seller, or admin).
 * For sellers, also syncs sellerStatus: "paused" when suspending, "approved" when reactivating,
 * so that getAllStores and getProducts filters remain consistent.
 */
const toggleSuspend = async (id) => {
    const user = await User_model_1.default.findById(id);
    if (!user)
        throw new Error("User not found");
    const becomingInactive = user.isActive;
    const update = { isActive: !user.isActive };
    if (user.role === "seller") {
        update.sellerStatus = becomingInactive ? "paused" : "approved";
    }
    const updated = await User_model_1.default.findByIdAndUpdate(id, update, { new: true }).select("-password");
    if (!updated)
        throw new Error("User not found");
    return updated;
};
exports.toggleSuspend = toggleSuspend;
/**
 * Pauses an active seller: sets sellerStatus to "paused" and isActive to false.
 * The frontend should use sellerStatus === "paused" to show an account-paused message.
 * @throws If the user is not found or is not a seller
 */
const pauseSeller = async (id) => {
    const user = await User_model_1.default.findById(id);
    if (!user)
        throw new Error("User not found");
    if (user.role !== "seller")
        throw new Error("User is not a seller");
    return User_model_1.default.findByIdAndUpdate(id, { sellerStatus: "paused", isActive: false }, { new: true }).select("-password");
};
exports.pauseSeller = pauseSeller;
/**
 * Reactivates a paused seller: restores sellerStatus to "approved" and isActive to true.
 * @throws If the user is not found or their sellerStatus is not "paused"
 */
const reactivateSeller = async (id) => {
    const user = await User_model_1.default.findById(id);
    if (!user)
        throw new Error("User not found");
    if (user.sellerStatus !== "paused")
        throw new Error("Seller is not paused");
    return User_model_1.default.findByIdAndUpdate(id, { sellerStatus: "approved", isActive: true }, { new: true }).select("-password");
};
exports.reactivateSeller = reactivateSeller;
/**
 * Soft-deletes a user: sets isActive to false and, if a seller, sets sellerStatus to "paused"
 * so their store and products are hidden immediately.
 * Cascades to products for vendor accounts so products can't be fetched directly by ID.
 * @throws If the user is not found
 */
const deleteUser = async (id) => {
    const user = await User_model_1.default.findById(id);
    if (!user)
        throw new Error("User not found");
    const update = { isActive: false };
    if (user.role === "seller")
        update.sellerStatus = "paused";
    const updated = await User_model_1.default.findByIdAndUpdate(id, update, { new: true }).select("-password");
    if (!updated)
        throw new Error("User not found");
    // Cascade: soft-delete all products owned by this vendor so they can't be fetched individually
    if (user.role === "seller" || user.role === "admin") {
        await Product_model_1.default.updateMany({ seller: id, isActive: true }, { isActive: false, pausedBySystem: false });
    }
    return updated;
};
exports.deleteUser = deleteUser;
/**
 * Degrades a seller back to buyer: clears role, sellerStatus, and storeInfo.
 * The user keeps their account and purchase history but loses seller privileges.
 * @throws If the user is not found or is not a seller
 */
const degradeSeller = async (id) => {
    const user = await User_model_1.default.findById(id);
    if (!user)
        throw new Error("User not found");
    if (user.role !== "seller")
        throw new Error("User is not a seller");
    return User_model_1.default.findByIdAndUpdate(id, {
        $set: { role: "buyer", sellerStatus: "none" },
        $unset: { storeInfo: "" },
    }, { new: true }).select("-password");
};
exports.degradeSeller = degradeSeller;
/**
 * Updates the authenticated user's profile fields.
 * Accepts name, email, phone, whatsappNumber (storeInfo.whatsappNumber), and avatar.
 * Deletes the previous Cloudinary avatar before uploading the new one.
 * Uses dot-notation $set to update storeInfo subdoc without clobbering other fields.
 */
const updateProfile = async (userId, data, avatarFile) => {
    const user = await User_model_1.default.findById(userId);
    if (!user)
        throw new Error("User not found");
    const setFields = {};
    const unsetFields = {};
    if (data.name?.trim())
        setFields.name = data.name.trim();
    if (data.email?.trim())
        setFields.email = data.email.trim().toLowerCase();
    if (data.phone?.trim())
        setFields.phone = data.phone.trim();
    if (data.whatsappNumber?.trim())
        setFields["storeInfo.whatsappNumber"] = data.whatsappNumber.trim();
    if (data.removeAvatar) {
        if (user.avatar) {
            try {
                await (0, cloudinary_1.deleteFromCloudinary)(user.avatar);
            }
            catch { }
        }
        unsetFields.avatar = "";
    }
    else if (avatarFile) {
        if (user.avatar)
            await (0, cloudinary_1.deleteFromCloudinary)(user.avatar);
        setFields.avatar = await (0, cloudinary_1.uploadToCloudinary)(avatarFile.buffer, "avatars");
    }
    const updateOp = {};
    if (Object.keys(setFields).length > 0)
        updateOp.$set = setFields;
    if (Object.keys(unsetFields).length > 0)
        updateOp.$unset = unsetFields;
    // Ensure there is at least one operation to avoid a Mongoose no-op
    if (!updateOp.$set && !updateOp.$unset) {
        const updated = await User_model_1.default.findById(userId).select("-password");
        if (!updated)
            throw new Error("User not found");
        return (0, auth_service_1.sanitizeUser)(updated);
    }
    const updated = await User_model_1.default.findByIdAndUpdate(userId, updateOp, { new: true, runValidators: true }).select("-password");
    if (!updated)
        throw new Error("User not found");
    return (0, auth_service_1.sanitizeUser)(updated);
};
exports.updateProfile = updateProfile;
//# sourceMappingURL=user.service.js.map