"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteSeller = exports.reactivateSeller = exports.pauseSeller = exports.rejectRequest = exports.approveRequest = exports.getAllRequests = exports.createSellerRequest = void 0;
const SellerRequest_model_1 = __importDefault(require("../models/SellerRequest.model"));
const User_model_1 = __importDefault(require("../models/User.model"));
const Product_model_1 = __importDefault(require("../models/Product.model"));
const cloudinary_1 = require("../config/cloudinary");
/**
 * Validates eligibility, uploads documents to Cloudinary, and creates a seller request.
 * Also sets the user's sellerStatus to "pending".
 * @throws If the user already has a pending request, is already a seller, or required files are missing
 */
const createSellerRequest = async (userId, data, files) => {
    const existing = await SellerRequest_model_1.default.findOne({ user: userId, status: "pending" });
    if (existing)
        throw new Error("You already have a pending seller request");
    const user = await User_model_1.default.findById(userId);
    if (user?.role === "seller")
        throw new Error("You are already a seller");
    if (!files.idDocument?.[0]) {
        throw new Error("ID document is required");
    }
    if (!files.productPhoto1?.[0] || !files.productPhoto2?.[0]) {
        throw new Error("Exactly 2 product images are required");
    }
    const [idDocumentUrl, img1, img2] = await Promise.all([
        (0, cloudinary_1.uploadToCloudinary)(files.idDocument[0].buffer, "seller-requests/docs"),
        (0, cloudinary_1.uploadToCloudinary)(files.productPhoto1[0].buffer, "seller-requests/products"),
        (0, cloudinary_1.uploadToCloudinary)(files.productPhoto2[0].buffer, "seller-requests/products"),
    ]);
    await User_model_1.default.findByIdAndUpdate(userId, { sellerStatus: "pending" });
    return SellerRequest_model_1.default.create({
        user: userId,
        ...data,
        idDocumentUrl,
        productImages: [img1, img2],
    });
};
exports.createSellerRequest = createSellerRequest;
/**
 * Returns all seller requests, optionally filtered by status, newest first.
 * @param status - One of "pending", "approved", or "rejected"
 */
const getAllRequests = async (status) => {
    const query = {};
    if (status)
        query.status = status;
    return SellerRequest_model_1.default.find(query)
        .populate("user", "name email avatar sellerStatus isActive")
        .sort({ createdAt: -1 });
};
exports.getAllRequests = getAllRequests;
/**
 * Approves a pending seller request and upgrades the user's role to "seller".
 * @throws If the request is not found or has already been processed
 */
const approveRequest = async (requestId) => {
    const request = await SellerRequest_model_1.default.findById(requestId);
    if (!request)
        throw new Error("Request not found");
    if (request.status !== "pending")
        throw new Error("Request already processed");
    // Update user FIRST so that if it fails the request stays "pending" and can be retried.
    // findByIdAndUpdate returns null silently when the user is not found — treat that as an error.
    const updatedUser = await User_model_1.default.findByIdAndUpdate(request.user, {
        $set: {
            role: "seller",
            sellerStatus: "approved",
            "storeInfo.storeName": request.businessName,
            "storeInfo.startDate": new Date(),
            ...(request.contactPhone ? { "storeInfo.whatsappNumber": request.contactPhone } : {}),
        },
    }, { new: true });
    if (!updatedUser) {
        throw new Error("User not found — seller upgrade failed");
    }
    request.status = "approved";
    request.reviewedAt = new Date();
    await request.save();
    return request;
};
exports.approveRequest = approveRequest;
/**
 * Rejects a pending seller request with an optional admin comment.
 * @throws If the request is not found or has already been processed
 */
const rejectRequest = async (requestId, comment) => {
    const request = await SellerRequest_model_1.default.findById(requestId);
    if (!request)
        throw new Error("Request not found");
    if (request.status !== "pending")
        throw new Error("Request already processed");
    request.status = "rejected";
    request.reviewedAt = new Date();
    if (comment)
        request.adminComment = comment;
    await request.save();
    await User_model_1.default.findByIdAndUpdate(request.user, { sellerStatus: "rejected" });
    return request;
};
exports.rejectRequest = rejectRequest;
/**
 * Pauses an approved seller: sets sellerStatus to "paused" and hides all their products.
 * @throws If the request or user is not found, not approved, or already deleted
 */
const pauseSeller = async (requestId) => {
    const request = await SellerRequest_model_1.default.findById(requestId);
    if (!request)
        throw new Error("Request not found");
    if (request.status !== "approved")
        throw new Error("Seller is not approved");
    const user = await User_model_1.default.findById(request.user);
    if (!user)
        throw new Error("User not found");
    if (user.isActive === false)
        throw new Error("Seller already deleted");
    await User_model_1.default.findByIdAndUpdate(request.user, { sellerStatus: "paused" });
    // Only hide products that are currently active — already-deleted products are untouched
    await Product_model_1.default.updateMany({ seller: request.user, isActive: true }, { isActive: false, pausedBySystem: true });
    return { sellerStatus: "paused", isActive: true };
};
exports.pauseSeller = pauseSeller;
/**
 * Reactivates a paused seller: sets sellerStatus back to "approved" and shows all their products.
 * @throws If the request or user is not found, not approved, or deleted
 */
const reactivateSeller = async (requestId) => {
    const request = await SellerRequest_model_1.default.findById(requestId);
    if (!request)
        throw new Error("Request not found");
    if (request.status !== "approved")
        throw new Error("Seller is not approved");
    const user = await User_model_1.default.findById(request.user);
    if (!user)
        throw new Error("User not found");
    if (user.isActive === false)
        throw new Error("Seller is deleted");
    await User_model_1.default.findByIdAndUpdate(request.user, { sellerStatus: "approved" });
    // Only restore products that were hidden BY the system pause, not manually deleted ones
    await Product_model_1.default.updateMany({ seller: request.user, pausedBySystem: true }, { isActive: true, pausedBySystem: false });
    return { sellerStatus: "approved", isActive: true };
};
exports.reactivateSeller = reactivateSeller;
/**
 * Soft-deletes a seller: sets user isActive to false and hides all their products.
 * Also removes deleted products from all users' favorites to avoid dead references.
 * @throws If the request is not found
 */
const deleteSeller = async (requestId) => {
    const request = await SellerRequest_model_1.default.findById(requestId);
    if (!request)
        throw new Error("Request not found");
    // Collect product IDs before deactivating for favorites cleanup
    const productIds = await Product_model_1.default.find({ seller: request.user }).distinct("_id");
    await User_model_1.default.findByIdAndUpdate(request.user, { isActive: false });
    // Permanent deletion — clear pausedBySystem so products stay hidden regardless
    await Product_model_1.default.updateMany({ seller: request.user }, { isActive: false, pausedBySystem: false });
    // Remove all deleted products from favorites arrays (cleanup dead references)
    if (productIds.length > 0) {
        await User_model_1.default.updateMany({ favorites: { $in: productIds } }, { $pull: { favorites: { $in: productIds } } });
    }
    return { isActive: false };
};
exports.deleteSeller = deleteSeller;
//# sourceMappingURL=seller.service.js.map