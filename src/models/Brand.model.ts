import mongoose, { Document, Schema } from "mongoose";

export interface IBrand extends Document {
  name: string;
  iconUrl?: string;
  promoImageUrl?: string;
  /** Controls display order in listings; lower values appear first. */
  order: number;
  /** Soft-delete flag; inactive brands are excluded from public queries. */
  isActive: boolean;
  /**
   * True only for the "Otros" fallback brand. Protected from deletion and name changes.
   * Products with unknown or deleted brands are automatically reassigned here.
   */
  isSystemBrand: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const brandSchema = new Schema<IBrand>(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    iconUrl: String,
    promoImageUrl: String,
    order: {
      type: Number,
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    isSystemBrand: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

// getAllBrands(): always filtered by isActive, ordered by order field
brandSchema.index({ isActive: 1, order: 1 });

export default mongoose.model<IBrand>("Brand", brandSchema);
