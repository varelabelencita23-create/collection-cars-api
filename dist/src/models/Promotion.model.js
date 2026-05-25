"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = require("mongoose");
const promotionSchema = new mongoose_1.Schema({
    imageUrl: {
        type: String,
        required: true,
    },
    type: {
        type: String,
        enum: ["offer", "new_store"],
        required: true,
    },
    isActive: {
        type: Boolean,
        default: true,
    },
    isDefault: {
        type: Boolean,
        default: false,
    },
    order: {
        type: Number,
        default: 0,
    },
    linkedStoreId: {
        type: mongoose_1.Schema.Types.ObjectId,
        ref: "User",
        required: false,
    },
}, { timestamps: true });
// Public feed: filter active promotions by type
promotionSchema.index({ type: 1, isActive: 1 });
// Cascade delete when a seller is removed: find all their promotions
promotionSchema.index({ linkedStoreId: 1 });
exports.default = (0, mongoose_1.model)("Promotion", promotionSchema);
//# sourceMappingURL=Promotion.model.js.map