"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = require("mongoose");
const categorySchema = new mongoose_1.Schema({
    name: {
        type: String,
        required: true,
        unique: true,
        trim: true,
    },
    displayOrder: {
        type: Number,
        default: 0,
    },
    isActive: {
        type: Boolean,
        default: true,
    },
}, { timestamps: true });
categorySchema.index({ isActive: 1, displayOrder: 1 });
exports.default = (0, mongoose_1.model)("Category", categorySchema);
//# sourceMappingURL=Category.model.js.map