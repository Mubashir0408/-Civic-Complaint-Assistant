import { randomInt } from "node:crypto";
import { PRIORITIES, STATUSES } from "../constants.js";
import { HttpError } from "../middleware/errors.js";
import { ComplaintModel, type Complaint } from "../models/complaint.model.js";
import type { ComplaintChanges, ListComplaintsQuery, NewComplaint } from "../schemas/complaint.schema.js";
import { analyzeComplaint, isAiConfigured } from "./ai.service.js";
import { findPossibleDuplicates } from "./duplicate.service.js";

const PAGE_SIZE = 20;
// No 0/O or 1/I, which are easy to mix up when copying a code by hand.
const CODE_LETTERS = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";

function createTrackingCode(): string {
  return "CF-" + Array.from({ length: 8 }, () => CODE_LETTERS[randomInt(CODE_LETTERS.length)]).join("");
}

function isDuplicateKeyError(error: unknown): boolean {
  return error instanceof Error && "code" in error && error.code === 11000;
}

async function saveWithTrackingCode(input: NewComplaint): Promise<Complaint> {
  for (let attempt = 1; ; attempt++) {
    try {
      const saved = await ComplaintModel.create({
        ...input,
        trackingCode: createTrackingCode(),
        status: "submitted",
        statusHistory: [{ status: "submitted", changedAt: new Date() }],
        aiAnalysis: { status: isAiConfigured ? "pending" : "not_configured" },
      });
      return saved.toObject();
    } catch (error) {
      // Two complaints getting the same code is extremely unlikely. If it happens, try a new one.
      if (!isDuplicateKeyError(error) || attempt === 3) throw error;
    }
  }
}

export async function submitComplaint(input: NewComplaint): Promise<Complaint> {
  const complaint = await saveWithTrackingCode(input);

  // The complaint is safely stored, so the citizen does not have to wait for the AI.
  void reviewAutomatically(complaint).catch((error: unknown) =>
    console.error(`Automatic review of ${complaint.trackingCode} failed:`, error),
  );
  return complaint;
}

/** Runs the AI analysis, then the duplicate check. The duplicate check also runs when the AI fails. */
async function reviewAutomatically(complaint: Complaint): Promise<void> {
  const { trackingCode } = complaint;

  if (isAiConfigured) {
    try {
      const { analysis, model } = await analyzeComplaint(complaint);
      await ComplaintModel.updateOne(
        { trackingCode },
        { $set: { aiAnalysis: { status: "completed", ...analysis, model, analyzedAt: new Date() } } },
      );
      // Only fill in blanks, so a choice made by the citizen or an admin is never replaced.
      await ComplaintModel.updateOne({ trackingCode, category: null }, { $set: { category: analysis.category } });
      await ComplaintModel.updateOne({ trackingCode, priority: null }, { $set: { priority: analysis.priority } });
    } catch (error) {
      console.error(`AI analysis of ${trackingCode} failed:`, error instanceof Error ? error.message : error);
      // A failed retry must not wipe an earlier successful analysis.
      await ComplaintModel.updateOne(
        { trackingCode, "aiAnalysis.status": { $ne: "completed" } },
        { $set: { "aiAnalysis.status": "failed" } },
      );
    }
  }

  const possibleDuplicates = await findPossibleDuplicates(await findByCode(trackingCode));
  await ComplaintModel.updateOne({ trackingCode }, { $set: { possibleDuplicates } });
}

async function findByCode(trackingCode: string): Promise<Complaint> {
  const complaint = await ComplaintModel.findOne({ trackingCode }).select("-_id -__v").lean<Complaint>();
  if (!complaint) throw new HttpError(404, "No complaint was found with that tracking code.");
  return complaint;
}

/** Returns only what a citizen may see. New fields stay private unless they are added here. */
export async function trackComplaint(trackingCode: string) {
  const complaint = await findByCode(trackingCode);
  return {
    trackingCode: complaint.trackingCode,
    title: complaint.title,
    category: complaint.category ?? null,
    submittedAt: complaint.createdAt,
    status: complaint.status,
    statusHistory: complaint.statusHistory,
    aiStatus: complaint.aiAnalysis.status,
    aiSummary: complaint.aiAnalysis.summary ?? null,
  };
}

export async function listComplaints({ search, duplicates, page, ...filters }: ListComplaintsQuery) {
  const query: Record<string, unknown> = {};
  for (const [field, value] of Object.entries(filters)) {
    if (value) query[field] = value;
  }
  if (duplicates) query["possibleDuplicates.0"] = { $exists: true };
  if (search) {
    // Escape special characters so the search text is matched literally.
    const pattern = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    query.$or = ["trackingCode", "title", "description", "location"].map((field) => ({ [field]: pattern }));
  }

  const [total, complaints] = await Promise.all([
    ComplaintModel.countDocuments(query),
    ComplaintModel.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE)
      .select("-_id trackingCode title location category priority status createdAt possibleDuplicates")
      .lean(),
  ]);

  return {
    complaints: complaints.map(({ possibleDuplicates, ...complaint }) => ({
      ...complaint,
      possibleDuplicateCount: possibleDuplicates.length,
    })),
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
  };
}

export async function getStats() {
  const countBy = (field: "status" | "priority") =>
    ComplaintModel.aggregate<{ _id: string | null; count: number }>([
      { $group: { _id: `$${field}`, count: { $sum: 1 } } },
    ]);
  const [statusCounts, priorityCounts] = await Promise.all([countBy("status"), countBy("priority")]);

  const pick = (counts: typeof statusCounts, key: string | null) =>
    counts.find((entry) => entry._id === key)?.count ?? 0;

  return {
    total: statusCounts.reduce((sum, entry) => sum + entry.count, 0),
    byStatus: Object.fromEntries(STATUSES.map((status) => [status, pick(statusCounts, status)])),
    byPriority: {
      ...Object.fromEntries(PRIORITIES.map((priority) => [priority, pick(priorityCounts, priority)])),
      unassessed: pick(priorityCounts, null),
    },
  };
}

export async function getComplaintDetails(trackingCode: string) {
  const complaint = await findByCode(trackingCode);
  const duplicates = await ComplaintModel.find({
    trackingCode: { $in: complaint.possibleDuplicates.map((match) => match.trackingCode) },
  })
    .select("-_id trackingCode title location status")
    .lean();

  return {
    ...complaint,
    possibleDuplicates: complaint.possibleDuplicates.flatMap((match) => {
      const other = duplicates.find((entry) => entry.trackingCode === match.trackingCode);
      return other ? [{ ...other, similarity: match.similarity }] : [];
    }),
  };
}

export async function updateComplaint(trackingCode: string, changes: ComplaintChanges) {
  const complaint = await ComplaintModel.findOne({ trackingCode });
  if (!complaint) throw new HttpError(404, "No complaint was found with that tracking code.");

  const now = new Date();
  if (changes.status && changes.status !== complaint.status) {
    complaint.status = changes.status;
    complaint.statusHistory.push({ status: changes.status, changedAt: now });
  }
  if (changes.category) complaint.category = changes.category;
  if (changes.priority) complaint.priority = changes.priority;
  if (changes.note) complaint.adminNotes.push({ text: changes.note, createdAt: now });
  await complaint.save();

  return getComplaintDetails(trackingCode);
}

/** Lets an admin retry after a failure, or after adding an API key. */
export async function retryAnalysis(trackingCode: string) {
  if (!isAiConfigured) throw new HttpError(503, "AI analysis is not configured. Set ANTHROPIC_API_KEY on the server.");
  await reviewAutomatically(await findByCode(trackingCode));
  return getComplaintDetails(trackingCode);
}
