import { Schema, model, Types } from "mongoose";

export const PRODUCT_CATEGORIES = [
  "Mainline",
  "Premium",
  "Treasure Hunt",
  "Super Treasure Hunt",
  "Rare",
  "JDM",
  "Muscle Cars",
] as const;

export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number];

export interface IProduct {
  title?: string;
  model: string;
  description?: string;
  category?: ProductCategory;
  price: number;
  stock: number;
  /** Between 1 and 3 Cloudinary URLs; validated at the schema level. */
  images: string[];
  brand: Types.ObjectId;
  seller: Types.ObjectId;
  condition?: "nuevo" | "sin_uso" | "usado";
  /** Soft-delete flag; inactive products are excluded from public queries. */
  isActive: boolean;
  /**
   * Set to true only when an admin pauses the seller — distinguishes system-hidden
   * products from ones the seller deleted manually.
   * Cleared on reactivation or when the seller explicitly deletes the product.
   */
  pausedBySystem: boolean;
  /**
   * User-defined display position. Lower values appear first.
   * Sellers and admins set this via the reorder endpoint.
   * Defaults to 0; ties broken by createdAt DESC.
   */
  displayOrder: number;
}

const productSchema = new Schema<IProduct>(
  {
    title: {
      type: String,
      required: false,
      trim: true,
    },
    model: {
      type: String,
      required: true,
      trim: true,
    },
    description: String,
    category: {
      type: String,
      enum: PRODUCT_CATEGORIES,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    stock: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    images: {
      type: [String],
      required: true,
      validate: {
        validator: (val: string[]) => val.length > 0 && val.length <= 3,
        message: "Product must have between 1 and 3 images",
      },
    },
    brand: {
      type: Schema.Types.ObjectId,
      ref: "Brand",
      required: true,
    },
    seller: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    condition: {
      type: String,
      enum: ["nuevo", "sin_uso", "usado"],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    pausedBySystem: {
      type: Boolean,
      default: false,
    },
    displayOrder: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

// ─── Indexes ──────────────────────────────────────────────────────────────────

// Home feed: isActive equality, then seller $in filter, then createdAt for sort
productSchema.index({ isActive: 1, seller: 1, createdAt: -1 });

// Brand filter in getProducts()
productSchema.index({ isActive: 1, brand: 1 });

// getMyProducts() — all products for a seller, newest first
productSchema.index({ seller: 1, createdAt: -1 });

// pause/reactivate: find only system-paused products to restore
productSchema.index({ seller: 1, pausedBySystem: 1 });

// store view / my-products: ordered by seller-defined position
productSchema.index({ seller: 1, displayOrder: 1, createdAt: -1 });

export default model<IProduct>("Product", productSchema);
