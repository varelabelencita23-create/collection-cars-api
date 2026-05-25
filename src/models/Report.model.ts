import { Schema, model, Document, Types } from "mongoose";

export const REPORT_REASONS = [
  "desnudos",
  "violencia",
  "ofensivo",
  "contenido_ilegal",
  "spam",
] as const;

export type ReportReason = (typeof REPORT_REASONS)[number];
export type ReportTargetType = "product" | "user" | "store";
export type ReportStatus = "pending" | "reviewed" | "dismissed";

export interface IReport extends Document {
  reporter: Types.ObjectId;
  targetType: ReportTargetType;
  targetId: Types.ObjectId;
  reason: ReportReason;
  description?: string;
  status: ReportStatus;
  createdAt: Date;
  updatedAt: Date;
}

const reportSchema = new Schema<IReport>(
  {
    reporter: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    targetType: {
      type: String,
      enum: ["product", "user", "store"],
      required: true,
    },
    targetId: {
      type: Schema.Types.ObjectId,
      required: true,
    },
    reason: {
      type: String,
      enum: REPORT_REASONS,
      required: true,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 500,
    },
    status: {
      type: String,
      enum: ["pending", "reviewed", "dismissed"],
      default: "pending",
    },
  },
  { timestamps: true }
);

reportSchema.index({ status: 1, createdAt: -1 });
reportSchema.index({ targetType: 1, targetId: 1 });
reportSchema.index({ reporter: 1 });

export default model<IReport>("Report", reportSchema);
