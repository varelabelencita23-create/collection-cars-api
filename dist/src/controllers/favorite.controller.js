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
exports.removeFavorite = exports.addFavorite = exports.getFavorites = void 0;
const favoriteService = __importStar(require("../services/favorite.service"));
/**
 * @desc    Get authenticated user's favorites
 * @route   GET /api/favorites
 * @access  Private
 */
const getFavorites = async (req, res) => {
    try {
        const favorites = await favoriteService.getFavorites(req.user.id);
        res.status(200).json({ success: true, favorites });
    }
    catch (error) {
        const msg = error instanceof Error ? error.message : "Error fetching favorites";
        res.status(500).json({ success: false, message: msg });
    }
};
exports.getFavorites = getFavorites;
/**
 * @desc    Add a product to favorites
 * @route   POST /api/favorites/:productId
 * @access  Private
 */
const addFavorite = async (req, res) => {
    try {
        const favorites = await favoriteService.addFavorite(req.user.id, req.params.productId);
        res.status(200).json({ success: true, favorites });
    }
    catch (error) {
        const msg = error instanceof Error ? error.message : "Error adding favorite";
        const status = msg === "Product not found" ? 404 : 400;
        res.status(status).json({ success: false, message: msg });
    }
};
exports.addFavorite = addFavorite;
/**
 * @desc    Remove a product from favorites
 * @route   DELETE /api/favorites/:productId
 * @access  Private
 */
const removeFavorite = async (req, res) => {
    try {
        const favorites = await favoriteService.removeFavorite(req.user.id, req.params.productId);
        res.status(200).json({ success: true, favorites });
    }
    catch (error) {
        const msg = error instanceof Error ? error.message : "Error removing favorite";
        res.status(500).json({ success: false, message: msg });
    }
};
exports.removeFavorite = removeFavorite;
//# sourceMappingURL=favorite.controller.js.map