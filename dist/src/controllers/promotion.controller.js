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
exports.deletePromotion = exports.deletePromotionsByStore = exports.getPromotionsByStore = exports.updatePromotion = exports.createPromotion = exports.getAdminPromotions = exports.getPromotions = void 0;
const promotionService = __importStar(require("../services/promotion.service"));
/**
 * @desc    Get all active promotions ordered by order field
 * @route   GET /api/promotions
 * @access  Public
 */
const getPromotions = async (_req, res) => {
    try {
        const promotions = await promotionService.getPromotions();
        res.status(200).json({ success: true, promotions });
    }
    catch (error) {
        const msg = error instanceof Error ? error.message : "Error fetching promotions";
        res.status(500).json({ success: false, message: msg });
    }
};
exports.getPromotions = getPromotions;
/**
 * @desc    Get ALL promotions (active + inactive) for admin management
 * @route   GET /api/promotions/admin/all
 * @access  Private/Admin
 */
const getAdminPromotions = async (req, res) => {
    try {
        const { type } = req.query;
        const promotions = await promotionService.getAllPromotions(typeof type === "string" ? type : undefined);
        res.status(200).json({ success: true, promotions });
    }
    catch (error) {
        const msg = error instanceof Error ? error.message : "Error fetching promotions";
        res.status(500).json({ success: false, message: msg });
    }
};
exports.getAdminPromotions = getAdminPromotions;
/**
 * @desc    Create a promotion (image upload to Cloudinary)
 * @route   POST /api/promotions
 * @access  Private/Admin
 */
const createPromotion = async (req, res) => {
    try {
        const imageFile = req.file;
        if (!imageFile) {
            res.status(400).json({ success: false, message: "Image file is required" });
            return;
        }
        const { type, order, linkedStoreId, isDefault } = req.body;
        if (!type) {
            res.status(400).json({ success: false, message: "type is required (offer | new_store)" });
            return;
        }
        const promotion = await promotionService.createPromotion({
            type: type,
            order: order ? Number(order) : undefined,
            linkedStoreId,
            isDefault: isDefault === "true" || isDefault === true,
        }, imageFile);
        res.status(201).json({ success: true, promotion });
    }
    catch (error) {
        console.error("[createPromotion]", error);
        const msg = error instanceof Error ? error.message : "Error creating promotion";
        const status = msg.startsWith("Maximum") ? 409 : 400;
        res.status(status).json({ success: false, message: msg });
    }
};
exports.createPromotion = createPromotion;
/**
 * @desc    Update a promotion's isActive and/or order
 * @route   PATCH /api/promotions/:id
 * @access  Private/Admin
 */
const updatePromotion = async (req, res) => {
    try {
        const { isActive, order, isDefault } = req.body;
        const promotion = await promotionService.updatePromotion(req.params.id, {
            isActive: isActive !== undefined ? Boolean(isActive) : undefined,
            order: order !== undefined ? Number(order) : undefined,
            isDefault: isDefault !== undefined ? Boolean(isDefault) : undefined,
        });
        res.status(200).json({ success: true, promotion });
    }
    catch (error) {
        const msg = error instanceof Error ? error.message : "Error updating promotion";
        const status = msg === "Promotion not found" ? 404 : msg.startsWith("Maximum") ? 409 : 400;
        res.status(status).json({ success: false, message: msg });
    }
};
exports.updatePromotion = updatePromotion;
/**
 * @desc    Get active promotions linked to a specific store
 * @route   GET /api/promotions/store/:storeId
 * @access  Public
 */
const getPromotionsByStore = async (req, res) => {
    try {
        const promotions = await promotionService.getPromotionsByStore(req.params.storeId);
        res.status(200).json({ success: true, promotions });
    }
    catch (error) {
        const msg = error instanceof Error ? error.message : "Error fetching store promotions";
        res.status(500).json({ success: false, message: msg });
    }
};
exports.getPromotionsByStore = getPromotionsByStore;
/**
 * @desc    Delete all promotions linked to a store (by storeId) and their Cloudinary images
 * @route   DELETE /api/promotions/store/:storeId
 * @access  Private/Admin
 */
const deletePromotionsByStore = async (req, res) => {
    try {
        const deleted = await promotionService.deletePromotionsByStore(req.params.storeId);
        res.status(200).json({ success: true, message: `${deleted} promotion(s) deleted` });
    }
    catch (error) {
        const msg = error instanceof Error ? error.message : "Error deleting store promotions";
        res.status(500).json({ success: false, message: msg });
    }
};
exports.deletePromotionsByStore = deletePromotionsByStore;
/**
 * @desc    Delete a promotion and its Cloudinary image
 * @route   DELETE /api/promotions/:id
 * @access  Private/Admin
 */
const deletePromotion = async (req, res) => {
    try {
        await promotionService.deletePromotion(req.params.id);
        res.status(200).json({ success: true, message: "Promotion deleted" });
    }
    catch (error) {
        const msg = error instanceof Error ? error.message : "Error deleting promotion";
        const status = msg === "Promotion not found" ? 404 : 500;
        res.status(status).json({ success: false, message: msg });
    }
};
exports.deletePromotion = deletePromotion;
//# sourceMappingURL=promotion.controller.js.map