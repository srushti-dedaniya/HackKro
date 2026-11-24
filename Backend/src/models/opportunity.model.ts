import mongoose, { Schema, Document, Model } from "mongoose";

export interface IRoundInfo {
  name: string;
  date: string;
  description: string;
  status: "upcoming" | "active" | "completed";
}

export interface IPrizeInfo {
  position: string;
  reward: string;
}

export interface IOpportunity extends Document<string> {
  _id: string;
  id: string;
  title: string;
  organizer: string;
  category: "hackathon" | "ideathon" | "hiring" | "workshop";
  mode: "Online" | "Offline" | "Hybrid";
  location: string;
  status: "open" | "ongoing" | "closed" | "closing-soon" | "upcoming";
  banner: "blue" | "indigo" | "emerald" | "amber";
  registrationDeadline: string;
  startDate: string;
  endDate: string;
  prize: string;
  teamSize?: {
    min: number;
    max: number;
  };
  description: string;
  eligibility: string[];
  tags: string[];
  rounds: IRoundInfo[];
  prizes: IPrizeInfo[];
  instructions: string[];
  featured?: boolean;
}

const RoundSchema = new Schema<IRoundInfo>(
  {
    name: { type: String, required: true },
    date: { type: String, required: true },
    description: { type: String, required: true },
    status: {
      type: String,
      enum: ["upcoming", "active", "completed"],
      default: "upcoming",
    },
  },
  { _id: false }
);

const PrizeSchema = new Schema<IPrizeInfo>(
  {
    position: { type: String, required: true },
    reward: { type: String, required: true },
  },
  { _id: false }
);

const OpportunitySchema = new Schema<IOpportunity>(
  {
    _id: { type: String, required: true },
    title: { type: String, required: true, trim: true },
    organizer: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ["hackathon", "ideathon", "hiring", "workshop"],
      required: true,
    },
    mode: {
      type: String,
      enum: ["Online", "Offline", "Hybrid"],
      default: "Online",
    },
    location: { type: String, default: "Virtual (Pan-India)" },
    status: {
      type: String,
      enum: ["open", "ongoing", "closed", "closing-soon", "upcoming"],
      default: "open",
    },
    banner: {
      type: String,
      enum: ["blue", "indigo", "emerald", "amber"],
      default: "blue",
    },
    registrationDeadline: { type: String, required: true },
    startDate: { type: String, required: true },
    endDate: { type: String, required: true },
    prize: { type: String, required: true },
    teamSize: {
      min: { type: Number, default: 1 },
      max: { type: Number, default: 4 },
    },
    description: { type: String, required: true },
    eligibility: { type: [String], default: [] },
    tags: { type: [String], default: [] },
    rounds: { type: [RoundSchema], default: [] },
    prizes: { type: [PrizeSchema], default: [] },
    instructions: { type: [String], default: [] },
    featured: { type: Boolean, default: false },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (_doc, ret) => {
        ret.id = ret._id;
        return ret;
      },
    },
  }
);

OpportunitySchema.virtual("id").get(function () {
  return this._id;
});

export const Opportunity: Model<IOpportunity> =
  mongoose.models.Opportunity || mongoose.model<IOpportunity>("Opportunity", OpportunitySchema);
