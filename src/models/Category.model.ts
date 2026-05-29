import { Schema, model } from "mongoose";

export interface ICategory {
  name: string;
  /** Controls display order in category listings; lower values appear first. */
  displayOrder: number;
  isActive: boolean;
}

const categorySchema = new Schema<ICategory>(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    displayOrder: {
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

categorySchema.index({ isActive: 1, displayOrder: 1 });

export default model<ICategory>("Category", categorySchema);
