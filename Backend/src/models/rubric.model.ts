import mongoose, { Schema, Document, Model } from "mongoose";

export interface IRubricCriterion {
  key: string;
  title: string;
  description: string;
  maxScore: number;
  required: boolean;
}

export interface IRubric extends Document {
  opportunityId: string;
  round: string;
  version: number;
  source: "development_default" | "organizer_configured";
  isBlind: boolean;
  criteria: IRubricCriterion[];
  totalMaxScore: number;
  createdAt: Date;
  updatedAt: Date;
}

const RubricCriterionSchema = new Schema<IRubricCriterion>(
  {
    key: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    maxScore: { type: Number, required: true, min: 1 },
    required: { type: Boolean, default: true },
  },
  { _id: false }
);

const RubricSchema = new Schema<IRubric>(
  {
    opportunityId: { type: String, required: true, index: true, trim: true },
    round: { type: String, required: true, trim: true },
    version: { type: Number, default: 1 },
    source: {
      type: String,
      enum: ["development_default", "organizer_configured"],
      default: "development_default",
    },
    isBlind: { type: Boolean, default: true },
    criteria: { type: [RubricCriterionSchema], required: true, default: [] },
    totalMaxScore: { type: Number, required: true, min: 1 },
  },
  { timestamps: true }
);

RubricSchema.index({ opportunityId: 1, round: 1 }, { unique: true });

export const Rubric: Model<IRubric> =
  mongoose.models.Rubric || mongoose.model<IRubric>("Rubric", RubricSchema);
