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
        required: true,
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
}, { timestamps: true });
exports.default = (0, mongoose_1.model)("Product", productSchema);
//# sourceMappingURL=Product.model.js.map