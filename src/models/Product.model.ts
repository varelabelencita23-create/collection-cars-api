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
  images: string[];
  brand: Types.ObjectId;
  seller: Types.ObjectId;
  condition?: "nuevo" | "sin_uso" | "usado";
  isActive: boolean;
  pausedBySystem: boolean;
  hidden: boolean;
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
    hidden: {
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


productSchema.index({ isActive: 1, seller: 1, createdAt: -1 });

productSchema.index({ isActive: 1, hidden: 1, createdAt: -1 });

productSchema.index({ isActive: 1, brand: 1 });

productSchema.index({ seller: 1, createdAt: -1 });

productSchema.index({ seller: 1, pausedBySystem: 1 });

productSchema.index({ seller: 1, displayOrder: 1, createdAt: -1 });

export default model<IProduct>("Product", productSchema);
