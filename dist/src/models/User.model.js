"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.VENDOR_ROLES = void 0;
const mongoose_1 = __importStar(require("mongoose"));
/**
 * Roles that act as public vendors — they can own products, have a public store,
 * and appear in the home feed. Admin inherits all seller capabilities plus extra permissions.
 * Use this in MongoDB queries instead of hardcoding role: "seller".
 */
exports.VENDOR_ROLES = ["seller", "admin"];
const storeInfoSchema = new mongoose_1.Schema({
    storeName: { type: String, trim: true },
    description: { type: String, trim: true },
    whatsappNumber: String,
    instagramUrl: String,
    facebookUrl: String,
    bannerImage: String,
    catalogPdfUrl: String,
    startDate: Date,
    promoImage: String,
}, { _id: false });
const userSchema = new mongoose_1.Schema({
    name: {
        type: String,
        required: true,
        trim: true,
    },
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true,
    },
    password: {
        type: String,
        select: false,
    },
    googleId: {
        type: String,
        unique: true,
        sparse: true,
    },
    avatar: String,
    phone: {
        type: String,
        trim: true,
    },
    role: {
        type: String,
        enum: ["buyer", "seller", "admin"],
        default: "buyer",
    },
    sellerStatus: {
        type: String,
        enum: ["none", "pending", "approved", "rejected", "paused"],
        default: "none",
    },
    storeInfo: storeInfoSchema,
    favorites: [
        {
            type: mongoose_1.Schema.Types.ObjectId,
            ref: "Product",
        },
    ],
    isActive: {
        type: Boolean,
        default: true,
    },
    averageRating: {
        type: Number,
        default: 0,
        min: 0,
        max: 5,
    },
    totalReviews: {
        type: Number,
        default: 0,
        min: 0,
    },
    isVerified: { type: Boolean, default: false },
    verificationCode: { type: String, select: false },
    verificationCodeExpires: { type: Date, select: false },
    verificationCodeSentAt: { type: Date, select: false },
    resetPasswordToken: { type: String, select: false },
    resetPasswordExpires: { type: Date, select: false },
    resetOtpAttempts: { type: Number, default: 0 },
    // ── Login brute-force protection ──────────────────────────────────────────
    // Both fields are hidden from normal selects to avoid leaking lockout state.
    failedLoginAttempts: { type: Number, default: 0, select: false },
    failedLoginLockUntil: { type: Date, default: null, select: false },
}, { timestamps: true });
// ─── Indexes ──────────────────────────────────────────────────────────────────
// Active seller lookup used on every getProducts() call
userSchema.index({ role: 1, isActive: 1, sellerStatus: 1 });
// Password reset: find user by token expiry (cleanup queries + fast lookup)
userSchema.index({ resetPasswordExpires: 1 }, { sparse: true });
// Email verification: TTL-style cleanup queries
userSchema.index({ verificationCodeExpires: 1 }, { sparse: true });
exports.default = mongoose_1.default.model("User", userSchema);
//# sourceMappingURL=User.model.js.map