import mongoose, { Document, Schema } from "mongoose";

export interface IBrand extends Document {
  name: string;
  iconUrl?: string;
  promoImageUrl?: string;
  /** Controls display order in listings; lower values appear first. */
  order: number;
  /** Soft-delete flag; inactive brands are excluded from public queries. */
  isActive: boolean;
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
  },
  { timestamps: true }
);

export default mongoose.model<IBrand>("Brand", brandSchema);
