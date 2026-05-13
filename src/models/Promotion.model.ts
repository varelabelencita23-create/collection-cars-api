import { Schema, model, Document } from "mongoose";

export type PromotionType = "offer" | "new_store";

export interface IPromotion extends Document {
  imageUrl: string;
  type: PromotionType;
  isActive: boolean;
  order: number;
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
    order: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

export default model<IPromotion>("Promotion", promotionSchema);
