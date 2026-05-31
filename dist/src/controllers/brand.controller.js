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
exports.deleteBrand = exports.reorderBrands = exports.updateBrand = exports.createBrand = exports.getBrandById = exports.getAllBrands = void 0;
const brandService = __importStar(require("../services/brand.service"));
const cloudinary_1 = require("../config/cloudinary");
/**
 * @desc    Get all brands
 * @route   GET /api/brands
 * @access  Public
 */
const getAllBrands = async (_req, res) => {
    try {
        const brands = await brandService.getAllBrands();
        res.status(200).json({ success: true, brands });
    }
    catch (error) {
        const msg = error instanceof Error ? error.message : "Error fetching brands";
        res.status(500).json({ success: false, message: msg });
    }
};
exports.getAllBrands = getAllBrands;
const getBrandById = async (req, res) => {
    try {
        const brand = await brandService.getBrandById(req.params.id);
        res.status(200).json({ success: true, brand });
    }
    catch (error) {
        const msg = error instanceof Error ? error.message : "Brand not found";
        res.status(404).json({ success: false, message: msg });
    }
};
exports.getBrandById = getBrandById;
/**
 * @desc    Create a brand
 * @route   POST /api/brands
 * @access  Private/Admin
 */
const createBrand = async (req, res) => {
    try {
        const { name, order } = req.body;
        if (!name) {
            res.status(400).json({ success: false, message: "Brand name is required" });
            return;
        }
        const files = req.files;
        let iconUrl;
        let promoImageUrl;
        if (files?.icon?.[0]) {
            iconUrl = await (0, cloudinary_1.uploadToCloudinary)(files.icon[0].buffer, "brands");
        }
        if (files?.promoImage?.[0]) {
            promoImageUrl = await (0, cloudinary_1.uploadToCloudinary)(files.promoImage[0].buffer, "brands");
        }
        const brand = await brandService.createBrand({
            name,
            iconUrl,
            promoImageUrl,
            order: order ? Number(order) : 0,
        });
        res.status(201).json({ success: true, brand });
    }
    catch (error) {
        const msg = error instanceof Error ? error.message : "Error creating brand";
        res.status(400).json({ success: false, message: msg });
    }
};
exports.createBrand = createBrand;
/**
 * @desc    Update a brand by ID
 * @route   PUT /api/brands/:id
 * @access  Private/Admin
 */
const updateBrand = async (req, res) => {
    try {
        const data = { ...req.body };
        const files = req.files;
        if (files?.icon?.[0]) {
            data.iconUrl = await (0, cloudinary_1.uploadToCloudinary)(files.icon[0].buffer, "brands");
        }
        if (files?.promoImage?.[0]) {
            data.promoImageUrl = await (0, cloudinary_1.uploadToCloudinary)(files.promoImage[0].buffer, "brands");
        }
        const brand = await brandService.updateBrand(req.params.id, data);
        res.status(200).json({ success: true, brand });
    }
    catch (error) {
        const msg = error instanceof Error ? error.message : "Error updating brand";
        const status = msg === "Brand not found" ? 404 : 400;
        res.status(status).json({ success: false, message: msg });
    }
};
exports.updateBrand = updateBrand;
/**
 * @desc    Bulk-update display order for a list of brands
 * @route   PATCH /api/brands/reorder
 * @access  Private/Admin
 */
const reorderBrands = async (req, res) => {
    try {
        const { items } = req.body;
        if (!Array.isArray(items) || items.length === 0) {
            res.status(400).json({ success: false, message: "items must be a non-empty array" });
            return;
        }
        await brandService.reorderBrands(items);
        res.status(200).json({ success: true });
    }
    catch (error) {
        const msg = error instanceof Error ? error.message : "Error reordering brands";
        res.status(400).json({ success: false, message: msg });
    }
};
exports.reorderBrands = reorderBrands;
/**
 * @desc    Delete a brand by ID
 * @route   DELETE /api/brands/:id
 * @access  Private/Admin
 */
const deleteBrand = async (req, res) => {
    try {
        const brand = await brandService.deleteBrand(req.params.id);
        res.status(200).json({ success: true, brand });
    }
    catch (error) {
        const msg = error instanceof Error ? error.message : "Error deleting brand";
        res.status(404).json({ success: false, message: msg });
    }
};
exports.deleteBrand = deleteBrand;
//# sourceMappingURL=brand.controller.js.map