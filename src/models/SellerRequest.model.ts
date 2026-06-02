import mongoose, { Document, Schema } from "mongoose";

export type RequestStatus = "pending" | "approved" | "rejected";

export interface ISellerRequest extends Document {
  user: mongoose.Types.ObjectId;
  businessName: string;
  description: string;
  instagramUrl?: string;
  facebookUrl?: string;
  tiktokUrl?: string;
  idDocumentUrl: string;
  productImages: string[];
  contactName: string;  
  contactEmail: string;
  contactPhone: string;
  status: RequestStatus;
  adminComment?: string;
  reviewedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const sellerRequestSchema = new Schema<ISellerRequest>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    businessName: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
    },
    instagramUrl: String,
    facebookUrl: String,
    tiktokUrl: String,
    idDocumentUrl: {
      type: String,
      required: true,
    },
    productImages: {
      type: [String],
      validate: {
        validator: function (val: string[]) {
          return val.length === 2;
        },
        message: "Exactly 2 product images are required",
      },
    },
    contactName: {
      type: String,
      required: true,
    },
    contactEmail: {
      type: String,
      required: true,
      lowercase: true,
    },
    contactPhone: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
    },
    adminComment: String,
    reviewedAt: Date,
  },
  { timestamps: true }
);

sellerRequestSchema.index({ status: 1, createdAt: -1 });
sellerRequestSchema.index({ user: 1, status: 1 });

export default mongoose.model<ISellerRequest>(
  "SellerRequest",
  sellerRequestSchema
);
