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
exports.default = (0, mongoose_1.model)("Promotion", promotionSchema);
//# sourceMappingURL=Promotion.model.js.map