"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteProduct = exports.updateProduct = exports.createProduct = exports.getProductById = exports.getMyProducts = exports.getSimilarProducts = exports.getProducts = void 0;
const mongoose_1 = require("mongoose");
const Product_model_1 = __importDefault(require("../models/Product.model"));
const User_model_1 = __importDefault(require("../models/User.model"));
const cloudinary_1 = require("../config/cloudinary");
/**
 * Returns a paginated list of active products sorted by seller rating (desc), then by date.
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
    // Only show products from sellers that are active and not paused
    const sellerFilter = {
        role: "seller",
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
                    // Temporary field used only for sorting; removed in $project below
                    _sellerRating: { $ifNull: [{ $arrayElemAt: ["$sellerData.averageRating", 0] }, 0] },
                    seller: { $arrayElemAt: ["$sellerData", 0] },
                },
            },
            { $sort: { _sellerRating: -1, createdAt: -1 } },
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
            { $project: { sellerData: 0, brandData: 0, _sellerRating: 0 } },
        ]),
    ]);
    return { products, total, page, pages: Math.ceil(total / limit) };
};
exports.getProducts = getProducts;
/**
 * Returns up to 6 active products similar to the given product.
 * Similarity criteria: same brand (required) + same category (when present),
 * excluding the product itself.
 * @throws If the reference product is not found or inactive
 */
const getSimilarProducts = async (id) => {
    const product = await Product_model_1.default.findById(id);
    if (!product || !product.isActive)
        throw new Error("Product not found");
    const query = {
        _id: { $ne: product._id },
        brand: product.brand,
        isActive: true,
    };
    if (product.category)
        query.category = product.category;
    return Product_model_1.default.find(query)
        .populate("brand", "name iconUrl")
        .populate("seller", "name storeInfo")
        .limit(6)
        .sort({ createdAt: -1 });
};
exports.getSimilarProducts = getSimilarProducts;
/**
 * Returns all products (active and inactive) belonging to the authenticated user.
 */
const getMyProducts = async (userId) => {
    return Product_model_1.default.find({ seller: userId })
        .populate("brand", "name iconUrl")
        .sort({ createdAt: -1 });
};
exports.getMyProducts = getMyProducts;
/**
 * Returns a single active product with populated brand and seller fields.
 * @throws If the product is not found or is inactive
 */
const getProductById = async (id) => {
    const product = await Product_model_1.default.findById(id)
        .populate("brand", "name iconUrl")
        .populate("seller", "name storeInfo");
    if (!product || !product.isActive)
        throw new Error("Product not found");
    return product;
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
    const images = await Promise.all(files.map((f) => (0, cloudinary_1.uploadToCloudinary)(f.buffer, "products")));
    return Product_model_1.default.create({ ...data, images, seller: sellerId });
};
exports.createProduct = createProduct;
/**
 * Updates a product's fields. Sellers can only edit their own products; admins can edit any.
 * Replaces all images if new files are provided.
 * @throws If the product is not found, the user is forbidden, or too many images are given
 */
const updateProduct = async (id, data, files, userId, userRole) => {
    const product = await Product_model_1.default.findById(id);
    if (!product)
        throw new Error("Product not found");
    if (userRole !== "admin" && product.seller.toString() !== userId) {
        throw new Error("Forbidden");
    }
    const update = { ...data };
    if (files && files.length > 0) {
        if (files.length > 3)
            throw new Error("Máximo 3 fotos por producto");
        if (product.images?.length) {
            await Promise.all(product.images.map((url) => (0, cloudinary_1.deleteFromCloudinary)(url)));
        }
        update.images = await Promise.all(files.map((f) => (0, cloudinary_1.uploadToCloudinary)(f.buffer, "products")));
    }
    return Product_model_1.default.findByIdAndUpdate(id, update, { new: true, runValidators: true });
};
exports.updateProduct = updateProduct;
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
    await product.save();
    return product;
};
exports.deleteProduct = deleteProduct;
//# sourceMappingURL=product.service.js.map