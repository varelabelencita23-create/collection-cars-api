"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.REPORT_REASONS = void 0;
const mongoose_1 = require("mongoose");
exports.REPORT_REASONS = [
    "desnudos",
    "violencia",
    "ofensivo",
    "contenido_ilegal",
    "spam",
];
const reportSchema = new mongoose_1.Schema({
    reporter: {
        type: mongoose_1.Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },
    targetType: {
        type: String,
        enum: ["product", "user", "store"],
        required: true,
    },
    targetId: {
        type: mongoose_1.Schema.Types.ObjectId,
        required: true,
    },
    reason: {
        type: String,
        enum: exports.REPORT_REASONS,
        required: true,
    },
    description: {
        type: String,
        trim: true,
        maxlength: 500,
    },
    status: {
        type: String,
        enum: ["pending", "reviewed", "dismissed"],
        default: "pending",
    },
}, { timestamps: true });
reportSchema.index({ status: 1, createdAt: -1 });
reportSchema.index({ targetType: 1, targetId: 1 });
reportSchema.index({ reporter: 1 });
exports.default = (0, mongoose_1.model)("Report", reportSchema);
//# sourceMappingURL=Report.model.js.map