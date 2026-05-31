"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = require("mongoose");
const catalogSchema = new mongoose_1.Schema({
    title: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, trim: true, maxlength: 500 },
    bannerImage: { type: String },
    seller: { type: mongoose_1.Schema.Types.ObjectId, ref: "User", required: true },
    products: [{ type: mongoose_1.Schema.Types.ObjectId, ref: "Product" }],
    isActive: { type: Boolean, default: true },
}, { timestamps: true });
catalogSchema.index({ seller: 1, isActive: 1, createdAt: -1 });
const Catalog = (0, mongoose_1.model)("Catalog", catalogSchema);
exports.default = Catalog;
//# sourceMappingURL=Catalog.model.js.map