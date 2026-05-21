import mongoose, { Document, Schema, Types } from "mongoose";

/** The three access levels in the system. Users start as "buyer" by default. */
export type UserRole = "buyer" | "seller" | "admin";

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
  /** Weighted average of all received ratings (0–5, 1 decimal). Only meaningful for sellers. */
  averageRating: number;
  /** Total number of ratings received. Only meaningful for sellers. */
  totalReviews: number;
  /** SHA-256 hash of the 6-digit password-reset code. Cleared after use. */
  resetPasswordToken?: string;
  /** UTC timestamp after which the reset code is no longer valid. */
  resetPasswordExpires?: Date;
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
    resetPasswordToken: { type: String, select: false },
    resetPasswordExpires: { type: Date, select: false },
  },
  { timestamps: true }
);

export default mongoose.model<IUser>("User", userSchema);
