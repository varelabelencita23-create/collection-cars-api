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
Object.defineProperty(exports, "__esModule", { value: true });
exports.getSellerRating = exports.createRating = void 0;
const ratingService = __importStar(require("../services/rating.service"));
/**
 * @desc    Submit a rating for a seller
 * @route   POST /api/ratings
 * @access  Private (buyer, seller, admin)
 */
const createRating = async (req, res) => {
    try {
        const { sellerId, rating } = req.body;
        if (!sellerId || rating === undefined) {
            res.status(400).json({ success: false, message: "sellerId and rating are required" });
            return;
        }
        const result = await ratingService.createRating(sellerId, req.user.id, Number(rating));
        res.status(201).json({ success: true, ...result });
    }
    catch (error) {
        const msg = error instanceof Error ? error.message : "Error submitting rating";
        const status = msg === "Seller not found" ? 404
            : msg === "You have already rated this seller" ? 409
                : msg === "You cannot rate yourself" ? 400
                    : msg === "Rating must be an integer between 1 and 5" ? 400
                        : 500;
        res.status(status).json({ success: false, message: msg });
    }
};
exports.createRating = createRating;
/**
 * @desc    Get rating summary for a seller
 * @route   GET /api/ratings/seller/:id
 * @access  Public
 */
const getSellerRating = async (req, res) => {
    try {
        const result = await ratingService.getSellerRating(req.params.id);
        res.status(200).json({ success: true, rating: result });
    }
    catch (error) {
        const msg = error instanceof Error ? error.message : "Error fetching rating";
        const status = msg === "Seller not found" ? 404 : 500;
        res.status(status).json({ success: false, message: msg });
    }
};
exports.getSellerRating = getSellerRating;
//# sourceMappingURL=rating.controller.js.map