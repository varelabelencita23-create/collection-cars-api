import mongoose, { Document, Schema, Types } from "mongoose";

export interface ISellerRating extends Document {
  seller: Types.ObjectId;
  rater: Types.ObjectId;
  rating: number;
  createdAt: Date;
  updatedAt: Date;
}

const sellerRatingSchema = new Schema<ISellerRating>(
  {
    seller: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    rater: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    rating: {
      type: Number,
      required: true,
      min: [1, "Rating must be at least 1"],
      max: [5, "Rating must be at most 5"],
      validate: {
        validator: Number.isInteger,
        message: "Rating must be an integer between 1 and 5",
      },
    },
  },
  { timestamps: true }
);

// One rating per user per seller
sellerRatingSchema.index({ seller: 1, rater: 1 }, { unique: true });

export default mongoose.model<ISellerRating>("SellerRating", sellerRatingSchema);
