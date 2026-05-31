"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PRODUCT_CATEGORIES = void 0;
const mongoose_1 = require("mongoose");
exports.PRODUCT_CATEGORIES = [
    "Mainline",
    "Premium",
    "Treasure Hunt",
    "Super Treasure Hunt",
    "Rare",
    "JDM",
    "Muscle Cars",
];
const productSchema = new mongoose_1.Schema({
    title: {
        type: String,
        required: false,
        trim: true,
    },
    model: {
        type: String,
        required: true,
        trim: true,
    },
    description: String,
    category: {
        type: String,
        enum: exports.PRODUCT_CATEGORIES,
    },
    price: {
        type: Number,
        required: true,
        min: 0,
    },
    stock: {
        type: Number,
        required: true,
        min: 0,
        default: 0,
    },
    images: {
        type: [String],
        required: true,
        validate: {
            validator: (val) => val.length > 0 && val.length <= 3,
            message: "Product must have between 1 and 3 images",
        },
    },
    brand: {
        type: mongoose_1.Schema.Types.ObjectId,
        ref: "Brand",
        required: true,
    },
    seller: {
        type: mongoose_1.Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },
    condition: {
        type: String,
        enum: ["nuevo", "sin_uso", "usado"],
    },
    isActive: {
        type: Boolean,
        default: true,
    },
    pausedBySystem: {
        type: Boolean,
        default: false,
    },
    displayOrder: {
        type: Number,
        default: 0,
    },
}, { timestamps: true });
// ─── Indexes ──────────────────────────────────────────────────────────────────
// Home feed: isActive equality, then seller $in filter, then createdAt for sort
productSchema.index({ isActive: 1, seller: 1, createdAt: -1 });
// Brand filter in getProducts()
productSchema.index({ isActive: 1, brand: 1 });
// getMyProducts() — all products for a seller, newest first
productSchema.index({ seller: 1, createdAt: -1 });
// pause/reactivate: find only system-paused products to restore
productSchema.index({ seller: 1, pausedBySystem: 1 });
// store view / my-products: ordered by seller-defined position
productSchema.index({ seller: 1, displayOrder: 1, createdAt: -1 });
exports.default = (0, mongoose_1.model)("Product", productSchema);
//# sourceMappingURL=Product.model.js.map