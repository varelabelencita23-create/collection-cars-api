"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteCatalog = exports.updateCatalog = exports.createCatalog = exports.getCatalogById = exports.getMyCatalogs = exports.getCatalogs = void 0;
const mongoose_1 = require("mongoose");
const Catalog_model_1 = __importDefault(require("../models/Catalog.model"));
const cloudinary_1 = require("../config/cloudinary");
const getCatalogs = async (filters) => {
    const { seller, page = 1, limit = 20 } = filters;
    const query = { isActive: true };
    if (seller)
        query.seller = new mongoose_1.Types.ObjectId(seller);
    const skip = (page - 1) * limit;
    const [total, docs] = await Promise.all([
        Catalog_model_1.default.countDocuments(query),
        Catalog_model_1.default.find(query)
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .populate("seller", "name avatar storeInfo")
            .lean(),
    ]);
    const catalogs = docs.map(({ products, ...rest }) => ({
        ...rest,
        productCount: products.length,
    }));
    return { catalogs, total, page, pages: Math.ceil(total / limit) };
};
exports.getCatalogs = getCatalogs;
const getMyCatalogs = async (sellerId) => {
    const docs = await Catalog_model_1.default.find({ seller: sellerId, isActive: true })
        .sort({ createdAt: -1 })
        .lean();
    return docs.map(({ products, ...rest }) => ({
        ...rest,
        productCount: products.length,
    }));
};
exports.getMyCatalogs = getMyCatalogs;
const getCatalogById = async (id) => {
    const catalog = await Catalog_model_1.default.findById(id)
        .populate("seller", "name avatar storeInfo averageRating totalReviews")
        .populate({
        path: "products",
        match: { isActive: true },
        populate: [
            { path: "brand", select: "name iconUrl" },
            { path: "seller", select: "name avatar storeInfo averageRating totalReviews" },
        ],
    })
        .lean();
    if (!catalog || !catalog.isActive)
        throw new Error("Catalog not found");
    return {
        ...catalog,
        productCount: catalog.products.length,
    };
};
exports.getCatalogById = getCatalogById;
const parseProductIds = (productsJson) => {
    if (productsJson === undefined)
        return undefined;
    try {
        const ids = JSON.parse(productsJson);
        if (!Array.isArray(ids))
            return [];
        return ids
            .filter((id) => typeof id === "string" && mongoose_1.Types.ObjectId.isValid(id))
            .map((id) => new mongoose_1.Types.ObjectId(id));
    }
    catch {
        return undefined;
    }
};
const createCatalog = async (data, bannerFile, sellerId) => {
    if (!data.title?.trim())
        throw new Error("El título es requerido");
    let bannerImage;
    if (bannerFile) {
        bannerImage = await (0, cloudinary_1.uploadToCloudinary)(bannerFile.buffer, "catalogs");
    }
    const productIds = parseProductIds(data.productsJson) ?? [];
    const catalog = await Catalog_model_1.default.create({
        title: data.title.trim(),
        description: data.description?.trim() || undefined,
        bannerImage,
        seller: new mongoose_1.Types.ObjectId(sellerId),
        products: productIds,
    });
    return { ...catalog.toObject(), productCount: catalog.products.length };
};
exports.createCatalog = createCatalog;
const updateCatalog = async (id, data, bannerFile, sellerId, role) => {
    const catalog = await Catalog_model_1.default.findById(id);
    if (!catalog || !catalog.isActive)
        throw new Error("Catalog not found");
    if (role !== "admin" && catalog.seller.toString() !== sellerId)
        throw new Error("Forbidden");
    if (data.title?.trim())
        catalog.title = data.title.trim();
    if (data.description !== undefined) {
        catalog.description = data.description.trim() || undefined;
    }
    if (bannerFile) {
        if (catalog.bannerImage)
            await (0, cloudinary_1.deleteFromCloudinary)(catalog.bannerImage);
        catalog.bannerImage = await (0, cloudinary_1.uploadToCloudinary)(bannerFile.buffer, "catalogs");
    }
    const parsedIds = parseProductIds(data.productsJson);
    if (parsedIds !== undefined) {
        catalog.products = parsedIds;
    }
    await catalog.save();
    return { ...catalog.toObject(), productCount: catalog.products.length };
};
exports.updateCatalog = updateCatalog;
const deleteCatalog = async (id, sellerId, role) => {
    const catalog = await Catalog_model_1.default.findById(id);
    if (!catalog || !catalog.isActive)
        throw new Error("Catalog not found");
    if (role !== "admin" && catalog.seller.toString() !== sellerId)
        throw new Error("Forbidden");
    catalog.isActive = false;
    await catalog.save();
    return { _id: catalog._id };
};
exports.deleteCatalog = deleteCatalog;
//# sourceMappingURL=catalog.service.js.map