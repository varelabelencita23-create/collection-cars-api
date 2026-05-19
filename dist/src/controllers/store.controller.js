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
exports.deleteStorePromoImage = exports.setStorePromoImage = exports.updateMyStore = exports.getMyStore = exports.getStoreById = exports.getAllStores = void 0;
const storeService = __importStar(require("../services/store.service"));
/**
 * @desc    List all active stores
 * @route   GET /api/stores
 * @access  Public
 */
const getAllStores = async (_req, res) => {
    try {
        const stores = await storeService.getAllStores();
        res.status(200).json({ success: true, stores });
    }
    catch (error) {
        const msg = error instanceof Error ? error.message : "Error fetching stores";
        res.status(500).json({ success: false, message: msg });
    }
};
exports.getAllStores = getAllStores;
/**
 * @desc    Get store profile and active products by seller id
 * @route   GET /api/stores/:id
 * @access  Public
 */
const getStoreById = async (req, res) => {
    try {
        const { store, products } = await storeService.getStoreById(req.params.id);
        res.status(200).json({ success: true, store, products });
    }
    catch (error) {
        const msg = error instanceof Error ? error.message : "Error fetching store";
        res.status(404).json({ success: false, message: msg });
    }
};
exports.getStoreById = getStoreById;
/**
 * @desc    Get the authenticated seller's store
 * @route   GET /api/store/me
 * @access  Private/Seller
 */
const getMyStore = async (req, res) => {
    try {
        const store = await storeService.getMyStore(req.user.id);
        res.status(200).json({ success: true, store });
    }
    catch (error) {
        const msg = error instanceof Error ? error.message : "Error fetching store";
        res.status(404).json({ success: false, message: msg });
    }
};
exports.getMyStore = getMyStore;
/**
 * @desc    Update the authenticated seller's store
 * @route   PUT /api/store/me
 * @access  Private/Seller
 */
const updateMyStore = async (req, res) => {
    try {
        const bannerFile = req.file;
        const storeInfo = await storeService.updateMyStore(req.user.id, req.body, bannerFile);
        res.status(200).json({ success: true, storeInfo });
    }
    catch (error) {
        const msg = error instanceof Error ? error.message : "Error updating store";
        res.status(400).json({ success: false, message: msg });
    }
};
exports.updateMyStore = updateMyStore;
/**
 * @desc    Set promo image for a store (admin only, max 10 stores)
 * @route   POST /api/stores/:id/promo-image
 * @access  Private/Admin
 */
const setStorePromoImage = async (req, res) => {
    try {
        const imageFile = req.file;
        if (!imageFile) {
            res.status(400).json({ success: false, message: "Image file is required" });
            return;
        }
        const promoImage = await storeService.setStorePromoImage(req.params.id, imageFile);
        res.status(200).json({ success: true, promoImage });
    }
    catch (error) {
        const msg = error instanceof Error ? error.message : "Error setting promo image";
        const status = msg === "Store not found" ? 404 :
            msg.startsWith("Maximum") ? 409 : 400;
        res.status(status).json({ success: false, message: msg });
    }
};
exports.setStorePromoImage = setStorePromoImage;
/**
 * @desc    Delete promo image for a store (admin only)
 * @route   DELETE /api/stores/:id/promo-image
 * @access  Private/Admin
 */
const deleteStorePromoImage = async (req, res) => {
    try {
        await storeService.deleteStorePromoImage(req.params.id);
        res.status(200).json({ success: true, message: "Promo image deleted" });
    }
    catch (error) {
        const msg = error instanceof Error ? error.message : "Error deleting promo image";
        const status = msg === "Store not found" || msg === "No promo image to delete" ? 404 : 500;
        res.status(status).json({ success: false, message: msg });
    }
};
exports.deleteStorePromoImage = deleteStorePromoImage;
//# sourceMappingURL=store.controller.js.map