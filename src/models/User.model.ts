import mongoose, { Document, Schema, Types } from "mongoose";

export type UserRole = "buyer" | "seller" | "admin";


export const VENDOR_ROLES = ["seller", "admin"] as const;

export type SellerStatus = "none" | "pending" | "approved" | "rejected" | "paused";

interface StoreInfo {
  storeName?: string;
  description?: string;
  whatsappNumber?: string;
  instagramUrl?: string;
  facebookUrl?: string;
  bannerImage?: string;
  catalogPdfUrl?: string;
  startDate?: Date;
  promoImage?: string;
}

export interface IUser extends Document {
  name: string;
  email: string;
  phone?: string;
  password?: string;
  googleId?: string;
  avatar?: string;
  role: UserRole;
  sellerStatus: SellerStatus;
  storeInfo?: StoreInfo;
  favorites: Types.ObjectId[];
  isActive: boolean;
  isVerified: boolean;
  verificationCode?: string;
  verificationCodeExpires?: Date;
  verificationCodeSentAt?: Date;
  resetPasswordToken?: string;
  resetPasswordExpires?: Date;
  resetOtpAttempts: number;
  failedLoginAttempts: number;
  failedLoginLockUntil?: Date | null;
  averageRating: number;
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
    failedLoginAttempts: { type: Number, default: 0, select: false },
    failedLoginLockUntil: { type: Date, default: null, select: false },
  },
  { timestamps: true }
);

userSchema.index({ role: 1, isActive: 1, sellerStatus: 1 });

userSchema.index({ resetPasswordExpires: 1 }, { sparse: true });

userSchema.index({ verificationCodeExpires: 1 }, { sparse: true });

export default mongoose.model<IUser>("User", userSchema);
