import mongoose, { Schema } from "mongoose";
import {
  AI_STATUSES,
  CATEGORIES,
  PRIORITIES,
  STATUSES,
  type AiStatus,
  type Category,
  type Priority,
  type Status,
} from "../constants.js";
import type { AiAnalysisResult } from "../schemas/ai.schema.js";

export interface Complaint {
  trackingCode: string;
  title: string;
  description: string;
  location: string;
  /** Chosen by the citizen, otherwise suggested by AI. An admin can correct it. */
  category?: Category;
  /** Suggested by AI. An admin can correct it. */
  priority?: Priority;
  status: Status;
  statusHistory: { status: Status; changedAt: Date }[];
  /** Private: only admins see these. */
  adminNotes: { text: string; createdAt: Date }[];
  /** What the AI returned, kept unchanged even if an admin corrects the fields above. */
  aiAnalysis: { status: AiStatus; model?: string; analyzedAt?: Date } & Partial<AiAnalysisResult>;
  possibleDuplicates: { trackingCode: string; similarity: number }[];
  createdAt: Date;
  updatedAt: Date;
}

const complaintSchema = new Schema<Complaint>(
  {
    trackingCode: { type: String, required: true, unique: true },
    title: { type: String, required: true },
    description: { type: String, required: true },
    location: { type: String, required: true },
    category: { type: String, enum: CATEGORIES },
    priority: { type: String, enum: PRIORITIES },
    status: { type: String, enum: STATUSES, required: true, index: true },
    statusHistory: [{ _id: false, status: { type: String, enum: STATUSES }, changedAt: Date }],
    adminNotes: [{ _id: false, text: String, createdAt: Date }],
    aiAnalysis: {
      status: { type: String, enum: AI_STATUSES, required: true },
      category: { type: String, enum: CATEGORIES },
      priority: { type: String, enum: PRIORITIES },
      summary: String,
      priorityReason: String,
      keyDetails: { type: [String], default: undefined },
      suggestedDepartment: String,
      model: String,
      analyzedAt: Date,
    },
    possibleDuplicates: [{ _id: false, trackingCode: String, similarity: Number }],
  },
  { timestamps: true },
);

complaintSchema.index({ createdAt: -1 });

export const ComplaintModel = mongoose.model<Complaint>("Complaint", complaintSchema);
