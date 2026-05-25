"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = require("mongoose");
const suggestionSchema = new mongoose_1.Schema({
    user: {
        type: mongoose_1.Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },
    message: {
        type: String,
        required: true,
        trim: true,
        maxlength: 1000,
    },
}, { timestamps: true });
suggestionSchema.index({ createdAt: -1 });
exports.default = (0, mongoose_1.model)("Suggestion", suggestionSchema);
//# sourceMappingURL=Suggestion.model.js.map