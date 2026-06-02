import mongoose, { Document, Schema } from "mongoose";

export interface IBrand extends Document {
  name: string;
  iconUrl?: string;
  promoImageUrl?: string;
  order: number;
  isActive: boolean;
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

brandSchema.index({ isActive: 1, order: 1 });

export default mongoose.model<IBrand>("Brand", brandSchema);
