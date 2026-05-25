import { Schema, model, Document, Types } from "mongoose";

export type PromotionType = "offer" | "new_store";

export interface IPromotion extends Document {
  imageUrl: string;
  type: PromotionType;
  isActive: boolean;
  isDefault: boolean;
  order: number;
  linkedStoreId?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const promotionSchema = new Schema<IPromotion>(
  {
    imageUrl: {
      type: String,
      required: true,
    },
    type: {
      type: String,
      enum: ["offer", "new_store"],
      required: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    isDefault: {
      type: Boolean,
      default: false,
    },
    order: {
      type: Number,
      default: 0,
    },
    linkedStoreId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: false,
    },
  },
  { timestamps: true }
);

// Public feed: filter active promotions by type
promotionSchema.index({ type: 1, isActive: 1 });

// Cascade delete when a seller is removed: find all their promotions
promotionSchema.index({ linkedStoreId: 1 });

export default model<IPromotion>("Promotion", promotionSchema);
