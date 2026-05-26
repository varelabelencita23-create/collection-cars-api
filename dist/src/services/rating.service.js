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
exports.getSellerRating = exports.createRating = void 0;
const mongoose_1 = require("mongoose");
const SellerRating_model_1 = __importDefault(require("../models/SellerRating.model"));
const User_model_1 = __importStar(require("../models/User.model"));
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
        role: { $in: User_model_1.VENDOR_ROLES },
        isActive: true,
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
        role: { $in: User_model_1.VENDOR_ROLES },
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