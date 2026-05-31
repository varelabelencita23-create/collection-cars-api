"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteBrand = exports.reorderBrands = exports.updateBrand = exports.createBrand = exports.getBrandById = exports.getAllBrands = exports.getOthersBrandId = void 0;
const Brand_model_1 = __importDefault(require("../models/Brand.model"));
const Product_model_1 = __importDefault(require("../models/Product.model"));
// Module-level cache — avoids repeated DB lookups after the first call.
let _othersBrandId = null;
/** Returns the ObjectId of the "Otros" system brand. Cached after first lookup. */
const getOthersBrandId = async () => {
    if (_othersBrandId)
        return _othersBrandId;
    const brand = await Brand_model_1.default.findOne({ isSystemBrand: true }).select("_id");
    if (!brand) {
        throw new Error("System brand 'Otros' not found — ensure server ran ensureOthersBrand()");
    }
    _othersBrandId = brand._id.toString();
    return _othersBrandId;
};
exports.getOthersBrandId = getOthersBrandId;
/** Returns all active brands sorted by display order, then alphabetically. */
const getAllBrands = async () => {
    return Brand_model_1.default.find({ isActive: true }).sort({ order: 1, name: 1 });
};
exports.getAllBrands = getAllBrands;
/**
 * Returns a single brand by ID.
 * @throws If the brand is not found
 */
const getBrandById = async (id) => {
    const brand = await Brand_model_1.default.findById(id);
    if (!brand)
        throw new Error("Brand not found");
    return brand;
};
exports.getBrandById = getBrandById;
/**
 * Creates a new brand with optional icon and promo image URLs.
 * @throws If a brand with the same name already exists
 */
const createBrand = async (data) => {
    const existing = await Brand_model_1.default.findOne({ name: data.name });
    if (existing)
        throw new Error("Brand already exists");
    return Brand_model_1.default.create(data);
};
exports.createBrand = createBrand;
/**
 * Updates an existing brand's fields. Strips isSystemBrand — clients cannot change that flag.
 * Rejects name changes on the system brand.
 * @throws If the brand is not found, or if attempting to rename the system brand
 */
const updateBrand = async (id, data) => {
    const brand = await Brand_model_1.default.findById(id);
    if (!brand)
        throw new Error("Brand not found");
    if (brand.isSystemBrand && data.name !== undefined && data.name !== brand.name) {
        throw new Error("No se puede renombrar la marca del sistema");
    }
    // Clients cannot change isSystemBrand regardless of what they send
    const { isSystemBrand: _strip, ...safeData } = data;
    return Brand_model_1.default.findByIdAndUpdate(id, safeData, { new: true, runValidators: true });
};
exports.updateBrand = updateBrand;
/**
 * Bulk-updates the `order` field for a list of brands.
 * Admin-only operation.
 */
const reorderBrands = async (items) => {
    if (items.length === 0)
        return;
    await Brand_model_1.default.bulkWrite(items.map(({ _id, order }) => ({
        updateOne: {
            filter: { _id },
            update: { $set: { order } },
        },
    })));
};
exports.reorderBrands = reorderBrands;
/**
 * Soft-deletes a brand. Before deactivating, reassigns all products
 * (active or inactive) that reference this brand to the "Otros" system brand.
 * @throws If the brand is not found or is the system brand
 */
const deleteBrand = async (id) => {
    const brand = await Brand_model_1.default.findById(id);
    if (!brand)
        throw new Error("Brand not found");
    if (brand.isSystemBrand) {
        throw new Error("No se puede eliminar la marca del sistema");
    }
    const othersBrandId = await (0, exports.getOthersBrandId)();
    // Cascade: reassign all products referencing this brand before deactivating it
    await Product_model_1.default.updateMany({ brand: brand._id }, { brand: othersBrandId });
    brand.isActive = false;
    await brand.save();
    return brand;
};
exports.deleteBrand = deleteBrand;
//# sourceMappingURL=brand.service.js.map