"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.reorderCategories = exports.getCategories = exports.seedCategories = void 0;
const Category_model_1 = __importDefault(require("../models/Category.model"));
/** Default seed values — mirror the product model enum so filters stay consistent. */
const DEFAULT_CATEGORIES = [
    "Mainline",
    "Premium",
    "Treasure Hunt",
    "Super Treasure Hunt",
    "Rare",
    "JDM",
    "Muscle Cars",
];
/**
 * Ensures all default categories exist in the DB.
 * Runs on server startup; idempotent.
 */
const seedCategories = async () => {
    const existing = await Category_model_1.default.find({}).select("name");
    const existingNames = new Set(existing.map((c) => c.name));
    const toInsert = DEFAULT_CATEGORIES
        .filter((name) => !existingNames.has(name))
        .map((name, i) => ({
        name,
        displayOrder: existing.length + i,
        isActive: true,
    }));
    if (toInsert.length > 0) {
        await Category_model_1.default.insertMany(toInsert);
        console.log(`[seed] ✅ ${toInsert.length} categoría(s) creada(s)`);
    }
};
exports.seedCategories = seedCategories;
/** Returns all active categories sorted by displayOrder, then alphabetically. */
const getCategories = async () => {
    return Category_model_1.default.find({ isActive: true }).sort({ displayOrder: 1, name: 1 });
};
exports.getCategories = getCategories;
/**
 * Bulk-updates displayOrder for a list of categories.
 * Admin-only operation.
 */
const reorderCategories = async (items) => {
    if (items.length === 0)
        return;
    await Category_model_1.default.bulkWrite(items.map(({ _id, displayOrder }) => ({
        updateOne: {
            filter: { _id },
            update: { $set: { displayOrder } },
        },
    })));
};
exports.reorderCategories = reorderCategories;
//# sourceMappingURL=category.service.js.map