import { Document, Schema, Types, model } from "mongoose";

export interface ICatalog extends Document {
  title: string;
  description?: string;
  bannerImage?: string;
  seller: Types.ObjectId;
  products: Types.ObjectId[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const catalogSchema = new Schema<ICatalog>(
  {
    title: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, trim: true, maxlength: 500 },
    bannerImage: { type: String },
    seller: { type: Schema.Types.ObjectId, ref: "User", required: true },
    products: [{ type: Schema.Types.ObjectId, ref: "Product" }],
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

catalogSchema.index({ seller: 1, isActive: 1, createdAt: -1 });

const Catalog = model<ICatalog>("Catalog", catalogSchema);
export default Catalog;
