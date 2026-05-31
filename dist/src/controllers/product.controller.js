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
exports.deleteProduct = exports.reorderProducts = exports.getProductCount = exports.getCategories = exports.updateProduct = exports.createProduct = exports.getProductById = exports.getMyProducts = exports.getSimilarProducts = exports.getProducts = void 0;
const productService = __importStar(require("../services/product.service"));
const Product_model_1 = require("../models/Product.model");
/**
 * @desc    Get a paginated list of products
 * @route   GET /api/products
 * @access  Public
 */
const getProducts = async (req, res) => {
    try {
        const { brand, seller, search, model, category, page, limit, minRating } = req.query;
        const result = await productService.getProducts({
            brand: typeof brand === "string" ? brand : undefined,
            seller: typeof seller === "string" ? seller : undefined,
            search: typeof search === "string" ? search : undefined,
            model: typeof model === "string" ? model : undefined,
            category: typeof category === "string" ? category : undefined,
            minRating: minRating ? Number(minRating) : undefined,
            page: page ? Number(page) : 1,
            limit: limit ? Number(limit) : 12,
        });
        res.status(200).json({ success: true, ...result });
    }
    catch (error) {
        const msg = error instanceof Error ? error.message : "Error fetching products";
        res.status(500).json({ success: false, message: msg });
    }
};
exports.getProducts = getProducts;
/**
 * @desc    Get products similar to a given product (same brand + category)
 * @route   GET /api/products/similar/:id
 * @access  Public
 */
const getSimilarProducts = async (req, res) => {
    try {
        const products = await productService.getSimilarProducts(req.params.id);
        res.status(200).json({ success: true, products });
    }
    catch (error) {
        const msg = error instanceof Error ? error.message : "Error fetching similar products";
        const status = msg === "Product not found" ? 404 : 500;
        res.status(status).json({ success: false, message: msg });
    }
};
exports.getSimilarProducts = getSimilarProducts;
/**
 * @desc    Get products of the authenticated user
 * @route   GET /api/products/mine
 * @access  Private
 */
const getMyProducts = async (req, res) => {
    try {
        const products = await productService.getMyProducts(req.user.id);
        res.status(200).json({ success: true, products });
    }
    catch (error) {
        const msg = error instanceof Error ? error.message : "Error fetching products";
        res.status(500).json({ success: false, message: msg });
    }
};
exports.getMyProducts = getMyProducts;
/**
 * @desc    Get a product by ID
 * @route   GET /api/products/:id
 * @access  Public
 */
const getProductById = async (req, res) => {
    try {
        const product = await productService.getProductById(req.params.id);
        res.status(200).json({ success: true, product });
    }
    catch (error) {
        const msg = error instanceof Error ? error.message : "Product not found";
        res.status(404).json({ success: false, message: msg });
    }
};
exports.getProductById = getProductById;
/**
 * @desc    Create a product
 * @route   POST /api/products
 * @access  Private/Seller/Admin
 */
const createProduct = async (req, res) => {
    try {
        const { title, model, description, category, condition, price, stock, brand } = req.body;
        if (!model || !price || !brand) {
            res.status(400).json({
                success: false,
                message: "model, price and brand are required",
            });
            return;
        }
        const files = req.files;
        const product = await productService.createProduct({
            title,
            model,
            description,
            category: category,
            condition,
            price: Number(price),
            stock: Number(stock || 0),
            brand,
        }, files || [], req.user.id);
        res.status(201).json({ success: true, product });
    }
    catch (error) {
        const msg = error instanceof Error ? error.message : "Error creating product";
        res.status(400).json({ success: false, message: msg });
    }
};
exports.createProduct = createProduct;
/**
 * @desc    Update a product by ID
 * @route   PUT /api/products/:id
 * @access  Private/Seller/Admin
 */
const updateProduct = async (req, res) => {
    try {
        const files = req.files;
        // keptImages: Cloudinary URLs the client wants to preserve.
        // Sent as a repeated FormData field (one entry per URL) or a single string.
        // We only accept values that look like https:// Cloudinary URLs.
        let keptImages;
        if (req.body.keptImages !== undefined) {
            const raw = req.body.keptImages;
            keptImages = (Array.isArray(raw) ? raw : [raw]).filter((u) => typeof u === "string" && u.startsWith("https://"));
        }
        const product = await productService.updateProduct(req.params.id, req.body, files || [], req.user.id, req.user.role, keptImages);
        res.status(200).json({ success: true, product });
    }
    catch (error) {
        const msg = error instanceof Error ? error.message : "Error updating product";
        const status = msg === "Forbidden" ? 403 : msg === "Product not found" ? 404 : 400;
        res.status(status).json({ success: false, message: msg });
    }
};
exports.updateProduct = updateProduct;
/**
 * @desc    List all available product categories
 * @route   GET /api/products/categories
 * @access  Public
 */
const getCategories = (_req, res) => {
    res.status(200).json({ success: true, categories: Product_model_1.PRODUCT_CATEGORIES });
};
exports.getCategories = getCategories;
/**
 * @desc    Get total count of all active products (admin stats)
 * @route   GET /api/products/count
 * @access  Private/Admin
 */
const getProductCount = async (_req, res) => {
    try {
        const total = await productService.countActiveProducts();
        res.status(200).json({ success: true, total });
    }
    catch (error) {
        const msg = error instanceof Error ? error.message : "Error counting products";
        res.status(500).json({ success: false, message: msg });
    }
};
exports.getProductCount = getProductCount;
/**
 * @desc    Bulk-update displayOrder for a list of products
 * @route   PATCH /api/products/reorder
 * @access  Private/Seller/Admin
 */
const reorderProducts = async (req, res) => {
    try {
        const { items } = req.body;
        if (!Array.isArray(items) || items.length === 0) {
            res.status(400).json({ success: false, message: "items must be a non-empty array" });
            return;
        }
        await productService.reorderProducts(req.user.id, req.user.role, items);
        res.status(200).json({ success: true });
    }
    catch (error) {
        const msg = error instanceof Error ? error.message : "Error reordering products";
        const status = msg === "Forbidden" ? 403 : 400;
        res.status(status).json({ success: false, message: msg });
    }
};
exports.reorderProducts = reorderProducts;
/**
 * @desc    Delete a product by ID
 * @route   DELETE /api/products/:id
 * @access  Private/Seller/Admin
 */
const deleteProduct = async (req, res) => {
    try {
        const product = await productService.deleteProduct(req.params.id, req.user.id, req.user.role);
        res.status(200).json({ success: true, product });
    }
    catch (error) {
        const msg = error instanceof Error ? error.message : "Error deleting product";
        const status = msg === "Forbidden" ? 403 : 404;
        res.status(status).json({ success: false, message: msg });
    }
};
exports.deleteProduct = deleteProduct;
//# sourceMappingURL=product.controller.js.map