"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.uploadMultiple = exports.uploadSingle = void 0;
const multer_1 = __importDefault(require("multer"));
const storage = multer_1.default.memoryStorage();
const imageFilter = (_req, file, cb) => {
    if (file.mimetype.startsWith("image/")) {
        cb(null, true);
    }
    else {
        cb(new Error("Only image files are allowed"));
    }
};
/** Single-file uploads: avatar, store banner, promo images (max 1 file). */
exports.uploadSingle = (0, multer_1.default)({
    storage,
    limits: { fileSize: 5 * 1024 * 1024, files: 1 },
    fileFilter: imageFilter,
});
/** Multi-file uploads: products (≤3), seller-requests (≤3 fields), brands (≤2 fields). */
exports.uploadMultiple = (0, multer_1.default)({
    storage,
    limits: { fileSize: 5 * 1024 * 1024, files: 5 },
    fileFilter: imageFilter,
});
//# sourceMappingURL=upload.middleware.js.map