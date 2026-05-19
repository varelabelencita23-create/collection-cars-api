"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteBrand = exports.updateBrand = exports.createBrand = exports.getBrandById = exports.getAllBrands = void 0;
const Brand_model_1 = __importDefault(require("../models/Brand.model"));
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
 * Updates an existing brand's fields.
 * @throws If the brand is not found
 */
const updateBrand = async (id, data) => {
    const brand = await Brand_model_1.default.findByIdAndUpdate(id, data, {
        new: true,
        runValidators: true,
    });
    if (!brand)
        throw new Error("Brand not found");
    return brand;
};
exports.updateBrand = updateBrand;
/**
 * Soft-deletes a brand by setting isActive to false.
 * @throws If the brand is not found
 */
const deleteBrand = async (id) => {
    const brand = await Brand_model_1.default.findByIdAndUpdate(id, { isActive: false }, { new: true });
    if (!brand)
        throw new Error("Brand not found");
    return brand;
};
exports.deleteBrand = deleteBrand;
//# sourceMappingURL=brand.service.js.map