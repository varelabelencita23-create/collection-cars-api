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
exports.deleteProduct = exports.reorderProducts = exports.updateProduct = exports.createProduct = exports.getProductById = exports.getMyProducts = exports.getSimilarProducts = exports.countActiveProducts = exports.getProducts = void 0;
const mongoose_1 = require("mongoose");
const Product_model_1 = __importDefault(require("../models/Product.model"));
const Brand_model_1 = __importDefault(require("../models/Brand.model"));
const User_model_1 = __importStar(require("../models/User.model"));
const cloudinary_1 = require("../config/cloudinary");
const brand_service_1 = require("./brand.service");
/**
 * Validates that the given brand ID exists and is active.
 * Falls back to the "Otros" system brand if the brand is missing or inactive.
 */
const resolveValidBrandId = async (brandId) => {
    const brand = await Brand_model_1.default.findById(brandId).select("_id isActive");
    if (brand && brand.isActive)
        return brandId;
    return (0, brand_service_1.getOthersBrandId)();
};
/**
 * Returns a paginated list of active products in random order for equal seller exposure.
 * Products from the last 7 days always surface first (recency bucket 0).
 * @param filters.brand - Filter by brand ObjectId
 * @param filters.seller - Filter by seller ObjectId
 * @param filters.search - Case-insensitive partial match on title
 * @param filters.model - Exact match on model field
 * @param filters.minRating - Only include products from sellers with at least this average rating
 * @param filters.page - Page number (default 1)
 * @param filters.limit - Results per page (default 12)
 */
const getProducts = async (filters) => {
    const { brand, seller, search, model, category, minRating, page = 1, limit = 20 } = filters;
    const query = { isActive: true };
    // aggregate() does not auto-cast strings to ObjectId — convert explicitly
    if (brand)
        query.brand = new mongoose_1.Types.ObjectId(brand);
    if (search)
        query.title = { $regex: search, $options: "i" };
    if (model)
        query.model = model;
    if (category)
        query.category = category;
    // Only show products from active, non-paused vendors (sellers and admins).
    // Admins share the product feed with sellers; their sellerStatus defaults to "none" (not paused).
    const sellerFilter = {
        role: { $in: User_model_1.VENDOR_ROLES },
        isActive: true,
        sellerStatus: { $ne: "paused" },
    };
    if (minRating !== undefined)
        sellerFilter.averageRating = { $gte: minRating };
    const activeSellerIds = await User_model_1.default.find(sellerFilter).distinct("_id");
    if (seller) {
        // Store page: skip entirely if seller is paused or deleted
        const isActive = activeSellerIds.some((id) => id.toString() === seller);
        if (!isActive)
            return { products: [], total: 0, page, pages: 0 };
        query.seller = new mongoose_1.Types.ObjectId(seller);
    }
    else {
        query.seller = { $in: activeSellerIds };
    }
    // Matches the 72-hour window used by the frontend isNewProduct() utility.
    const seventyTwoHoursAgo = new Date(Date.now() - 72 * 60 * 60 * 1000);
    const [total, products] = await Promise.all([
        Product_model_1.default.countDocuments(query),
        Product_model_1.default.aggregate([
            { $match: query },
            {
                $lookup: {
                    from: "users",
                    localField: "seller",
                    foreignField: "_id",
                    as: "sellerData",
                    pipeline: [
                        { $project: { name: 1, storeInfo: 1, averageRating: 1, totalReviews: 1 } },
                    ],
                },
            },
            {
                $addFields: {
                    seller: { $arrayElemAt: ["$sellerData", 0] },
                    // Random seed assigned per document per request — gives all sellers equal exposure.
                    _randomSeed: { $rand: {} },
                    // Recency bucket: 0 = last 72 h (shows "Nuevo" badge in app), 1 = everything else.
                    // Keeps the "new" group at the top of the feed, matching the frontend isNewProduct() window.
                    _recencyBucket: {
                        $cond: {
                            if: { $gte: ["$createdAt", seventyTwoHoursAgo] },
                            then: 0,
                            else: 1,
                        },
                    },
                },
            },
            // Store view: sort by seller-defined display order, then by creation date.
            // Global catalog: random within each recency bucket for equal seller exposure.
            {
                $sort: (seller
                    ? { displayOrder: 1, createdAt: -1 }
                    : { _recencyBucket: 1, _randomSeed: 1 }),
            },
            { $skip: (page - 1) * limit },
            { $limit: limit },
            {
                $lookup: {
                    from: "brands",
                    localField: "brand",
                    foreignField: "_id",
                    as: "brandData",
                    pipeline: [{ $project: { name: 1, iconUrl: 1 } }],
                },
            },
            {
                $addFields: {
                    brand: { $arrayElemAt: ["$brandData", 0] },
                },
            },
            { $project: { sellerData: 0, brandData: 0, _randomSeed: 0, _recencyBucket: 0 } },
        ]),
    ]);
    return { products, total, page, pages: Math.ceil(total / limit) };
};
exports.getProducts = getProducts;
/**
 * Returns the total count of all active products across every seller.
 * Returns the total count of active products from active, non-paused sellers.
 * Mirrors the same seller filter used by getProducts so the admin stats count
 * matches exactly what buyers see in the home feed.
 */
const countActiveProducts = async () => {
    const activeSellerIds = await User_model_1.default.find({
        role: { $in: User_model_1.VENDOR_ROLES },
        isActive: true,
        sellerStatus: { $ne: "paused" },
    }).distinct("_id");
    return Product_model_1.default.countDocuments({ isActive: true, seller: { $in: activeSellerIds } });
};
exports.countActiveProducts = countActiveProducts;
/**
 * Returns up to 6 active products similar to the given product.
 * Similarity criteria: same brand (required) + same category (when present),
 * excluding the product itself. Only includes products from active, non-paused vendors.
 * @throws If the reference product is not found or inactive
 */
const getSimilarProducts = async (id) => {
    const product = await Product_model_1.default.findById(id);
    if (!product || !product.isActive)
        throw new Error("Product not found");
    const activeSellerIds = await User_model_1.default.find({
        role: { $in: User_model_1.VENDOR_ROLES },
        isActive: true,
        sellerStatus: { $ne: "paused" },
    }).distinct("_id");
    const query = {
        _id: { $ne: product._id },
        brand: product.brand,
        isActive: true,
        seller: { $in: activeSellerIds },
    };
    if (product.category)
        query.category = product.category;
    return Product_model_1.default.find(query)
        .populate("brand", "name iconUrl")
        .populate("seller", "name storeInfo phone")
        .limit(6)
        .sort({ createdAt: -1 });
};
exports.getSimilarProducts = getSimilarProducts;
/**
 * Returns all non-deleted products belonging to the authenticated user.
 * Includes system-paused products (isActive=false, pausedBySystem=true) so sellers
 * can see which products are temporarily hidden by admin action.
 * Excludes explicitly deleted products (isActive=false, pausedBySystem=false).
 */
const getMyProducts = async (userId) => {
    return Product_model_1.default.find({
        seller: userId,
        $or: [{ isActive: true }, { pausedBySystem: true }],
    })
        .populate("brand", "name iconUrl")
        .sort({ displayOrder: 1, createdAt: -1 });
};
exports.getMyProducts = getMyProducts;
/**
 * Returns a single active product with populated brand and seller fields.
 * Also verifies the seller is active and not paused — prevents returning
 * products from deleted or suspended vendors when fetched directly by ID.
 * @throws If the product is not found, inactive, or its seller is unavailable
 */
const getProductById = async (id) => {
    const raw = await Product_model_1.default.findOne({ _id: id, isActive: true }).select("seller");
    if (!raw)
        throw new Error("Product not found");
    const sellerOk = await User_model_1.default.exists({
        _id: raw.seller,
        role: { $in: User_model_1.VENDOR_ROLES },
        isActive: true,
        sellerStatus: { $ne: "paused" },
    });
    if (!sellerOk)
        throw new Error("Product not found");
    return Product_model_1.default.findById(id)
        .populate("brand", "name iconUrl")
        .populate("seller", "name storeInfo phone");
};
exports.getProductById = getProductById;
/**
 * Uploads images to Cloudinary and creates a new product.
 * @param files - Multer files; between 1 and 3 images required
 * @param sellerId - ObjectId of the authenticated seller
 * @throws If no images are provided or more than 3 are uploaded
 */
const createProduct = async (data, files, sellerId) => {
    if (!files || files.length === 0)
        throw new Error("At least 1 image is required");
    if (files.length > 3)
        throw new Error("Maximum 3 images allowed");
    const [images, resolvedBrand] = await Promise.all([
        Promise.all(files.map((f) => (0, cloudinary_1.uploadToCloudinary)(f.buffer, "products"))),
        resolveValidBrandId(data.brand),
    ]);
    return Product_model_1.default.create({ ...data, brand: resolvedBrand, images, seller: sellerId });
};
exports.createProduct = createProduct;
/**
 * Updates a product's fields. Sellers can only edit their own products; admins can edit any.
 * Replaces all images if new files are provided.
 * @throws If the product is not found, the user is forbidden, or too many images are given
 */
const updateProduct = async (id, data, files, userId, userRole, 
/** Cloudinary URLs from the existing product that the client wants to keep.
 *  When provided, only these URLs survive; any URL not in the list is deleted
 *  from Cloudinary. When undefined, existing images are left untouched. */
keptImages) => {
    const product = await Product_model_1.default.findById(id);
    if (!product)
        throw new Error("Product not found");
    if (userRole !== "admin" && product.seller.toString() !== userId) {
        throw new Error("Forbidden");
    }
    const update = { ...data };
    if (data.brand) {
        update.brand = await resolveValidBrandId(data.brand);
    }
    const hasNewFiles = files && files.length > 0;
    const hasImageUpdate = hasNewFiles || keptImages !== undefined;
    if (hasImageUpdate) {
        // Kept images: explicit list if provided, otherwise all current images stay
        const kept = keptImages ?? [...(product.images ?? [])];
        const newCount = hasNewFiles ? files.length : 0;
        const totalCount = kept.length + newCount;
        if (totalCount === 0)
            throw new Error("El producto debe tener al menos 1 imagen");
        if (totalCount > 3)
            throw new Error("Máximo 3 fotos por producto");
        // Only delete from Cloudinary the URLs explicitly dropped by the client
        const removedUrls = (product.images ?? []).filter((url) => !kept.includes(url));
        if (removedUrls.length > 0) {
            await Promise.all(removedUrls.map((url) => (0, cloudinary_1.deleteFromCloudinary)(url)));
        }
        // Upload new files and append them after the kept images
        const uploadedUrls = hasNewFiles
            ? await Promise.all(files.map((f) => (0, cloudinary_1.uploadToCloudinary)(f.buffer, "products")))
            : [];
        update.images = [...kept, ...uploadedUrls];
    }
    return Product_model_1.default.findByIdAndUpdate(id, update, { new: true, runValidators: true });
};
exports.updateProduct = updateProduct;
/**
 * Bulk-updates displayOrder for a list of products.
 * Sellers can only reorder their own products; admins can reorder any.
 * @throws If any product doesn't belong to the requesting seller
 */
const reorderProducts = async (userId, userRole, items) => {
    if (items.length === 0)
        return;
    if (userRole !== "admin") {
        const owned = await Product_model_1.default.find({
            _id: { $in: items.map((i) => i._id) },
            seller: userId,
        }).select("_id");
        if (owned.length !== items.length)
            throw new Error("Forbidden");
    }
    await Product_model_1.default.bulkWrite(items.map(({ _id, displayOrder }) => ({
        updateOne: {
            filter: { _id },
            update: { $set: { displayOrder } },
        },
    })));
};
exports.reorderProducts = reorderProducts;
/**
 * Soft-deletes a product by setting isActive to false.
 * Sellers can only delete their own products; admins can delete any.
 * @throws If the product is not found or the user is forbidden
 */
const deleteProduct = async (id, userId, userRole) => {
    const product = await Product_model_1.default.findById(id);
    if (!product)
        throw new Error("Product not found");
    if (userRole !== "admin" && product.seller.toString() !== userId) {
        throw new Error("Forbidden");
    }
    product.isActive = false;
    product.pausedBySystem = false; // Explicit delete — must not be resurrected on seller reactivation
    await product.save();
    // Remove from all favorites arrays — avoids accumulating dead references
    await User_model_1.default.updateMany({ favorites: product._id }, { $pull: { favorites: product._id } });
    return product;
};
exports.deleteProduct = deleteProduct;
//# sourceMappingURL=product.service.js.map