import { Schema, model, Document, Types } from "mongoose";

export interface ISuggestion extends Document {
  user: Types.ObjectId;
  message: string;
  createdAt: Date;
  updatedAt: Date;
}

const suggestionSchema = new Schema<ISuggestion>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
    },
  },
  { timestamps: true }
);

suggestionSchema.index({ createdAt: -1 });

export default model<ISuggestion>("Suggestion", suggestionSchema);
