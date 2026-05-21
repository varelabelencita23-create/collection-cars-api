"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getSellerRating = exports.createRating = void 0;
const mongoose_1 = require("mongoose");
const SellerRating_model_1 = __importDefault(require("../models/SellerRating.model"));
const User_model_1 = __importDefault(require("../models/User.model"));
/**
 * Submits a rating for a seller and recalculates their average.
 * @throws If the seller doesn't exist, the rater is the seller themselves, or a duplicate rating is attempted
 */
const createRating = async (sellerId, raterId, rating) => {
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
        throw new Error("Rating must be an integer between 1 and 5");
    }
    if (sellerId === raterId) {
        throw new Error("You cannot rate yourself");
    }
    const seller = await User_model_1.default.findOne({
        _id: sellerId,
        role: "seller",
        isActive: true,
        sellerStatus: "approved",
    });
    if (!seller)
        throw new Error("Seller not found");
    try {
        await SellerRating_model_1.default.create({ seller: sellerId, rater: raterId, rating });
    }
    catch (err) {
        if (err.code === 11000) {
            throw new Error("You have already rated this seller");
        }
        throw err;
    }
    // Recalculate from all existing ratings to avoid floating-point drift
    const [agg] = await SellerRating_model_1.default.aggregate([
        { $match: { seller: new mongoose_1.Types.ObjectId(sellerId) } },
        { $group: { _id: null, avg: { $avg: "$rating" }, count: { $sum: 1 } } },
    ]);
    const avg = agg?.avg ?? 0;
    const count = agg?.count ?? 0;
    await User_model_1.default.findByIdAndUpdate(sellerId, {
        averageRating: Math.round(avg * 10) / 10,
        totalReviews: count,
    });
    return { averageRating: Math.round(avg * 10) / 10, totalReviews: count };
};
exports.createRating = createRating;
/**
 * Returns the rating summary for a seller.
 * @throws If the seller is not found or is inactive
 */
const getSellerRating = async (sellerId) => {
    const seller = await User_model_1.default.findOne({
        _id: sellerId,
        role: "seller",
        isActive: true,
    }).select("name averageRating totalReviews storeInfo");
    if (!seller)
        throw new Error("Seller not found");
    return {
        sellerId: seller._id,
        name: seller.name,
        storeName: seller.storeInfo?.storeName,
        averageRating: seller.averageRating,
        totalReviews: seller.totalReviews,
    };
};
exports.getSellerRating = getSellerRating;
//# sourceMappingURL=rating.service.js.map