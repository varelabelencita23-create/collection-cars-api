import mongoose, { Document, Schema, Types } from "mongoose";

/** The three access levels in the system. Users start as "buyer" by default. */
export type UserRole = "buyer" | "seller" | "admin";

/**
 * Roles that act as public vendors — they can own products, have a public store,
 * and appear in the home feed. Admin inherits all seller capabilities plus extra permissions.
 * Use this in MongoDB queries instead of hardcoding role: "seller".
 */
export const VENDOR_ROLES = ["seller", "admin"] as const;

/** Tracks where a user is in the seller approval flow. Defaults to "none". */
export type SellerStatus = "none" | "pending" | "approved" | "rejected" | "paused";

/** Embedded sub-document stored inside the user; only populated for sellers. */
interface StoreInfo {
  storeName?: string;
  description?: string;
  whatsappNumber?: string;
  instagramUrl?: string;
  facebookUrl?: string;
  bannerImage?: string;
  catalogPdfUrl?: string;
  /** Set automatically when the admin approves the seller request. Never editable by the user. */
  startDate?: Date;
  /** Promotional image set by admin. Max 10 stores may have this active at once. */
  promoImage?: string;
}

export interface IUser extends Document {
  name: string;
  email: string;
  phone?: string;
  /** Not selected by default — use .select("+password") when needed. */
  password?: string;
  /** Sparse unique index; present only for Google-linked accounts. */
  googleId?: string;
  avatar?: string;
  role: UserRole;
  sellerStatus: SellerStatus;
  /** Populated only after the seller request is approved. */
  storeInfo?: StoreInfo;
  /** Product ObjectIds saved as favorites by this user. */
  favorites: Types.ObjectId[];
  isActive: boolean;
  isVerified: boolean;
  /** SHA-256 hash of the 6-digit email-verification OTP. select: false. */
  verificationCode?: string;
  verificationCodeExpires?: Date;
  /** Timestamp of the last OTP send — used to enforce the 60 s resend cooldown. select: false. */
  verificationCodeSentAt?: Date;
  /** SHA-256 hash of the 6-digit password-reset code. Cleared after use. */
  resetPasswordToken?: string;
  /** UTC timestamp after which the reset code is no longer valid. */
  resetPasswordExpires?: Date;
  /** Counts failed attempts on the current reset code. Voids code after 5. */
  resetOtpAttempts: number;
  /**
   * Consecutive failed password attempts since the last successful login.
   * Resets to 0 on every successful login. Not selected by default.
   */
  failedLoginAttempts: number;
  /**
   * UTC timestamp until which password-based login is blocked for this account.
   * Set when failedLoginAttempts reaches the threshold; cleared on success.
   * Not selected by default.
   */
  failedLoginLockUntil?: Date | null;
  /** Weighted average of all received ratings (0–5, 1 decimal). Only meaningful for sellers. */
  averageRating: number;
  /** Total number of ratings received. Only meaningful for sellers. */
  totalReviews: number;
  createdAt: Date;
  updatedAt: Date;
}

const storeInfoSchema = new Schema<StoreInfo>(
  {
    storeName: { type: String, trim: true },
    description: { type: String, trim: true },
    whatsappNumber: String,
    instagramUrl: String,
    facebookUrl: String,
    bannerImage: String,
    catalogPdfUrl: String,
    startDate: Date,
    promoImage: String,
  },
  { _id: false }
);

const userSchema = new Schema<IUser>(
  {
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
        type: Schema.Types.ObjectId,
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
  },
  { timestamps: true }
);

// ─── Indexes ──────────────────────────────────────────────────────────────────

// Active seller lookup used on every getProducts() call
userSchema.index({ role: 1, isActive: 1, sellerStatus: 1 });

// Password reset: find user by token expiry (cleanup queries + fast lookup)
userSchema.index({ resetPasswordExpires: 1 }, { sparse: true });

// Email verification: TTL-style cleanup queries
userSchema.index({ verificationCodeExpires: 1 }, { sparse: true });

export default mongoose.model<IUser>("User", userSchema);
