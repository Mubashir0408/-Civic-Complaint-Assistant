import { ComplaintModel, type Complaint } from "../models/complaint.model.js";

const LOOK_BACK_DAYS = 30;
const MAX_CANDIDATES = 300;
const MIN_LOCATION_SIMILARITY = 0.5;
const MIN_TEXT_SIMILARITY = 0.3;

const COMMON_WORDS = new Set(
  "a an and are at been by for from has have in is it near of on our please since that the there this to very was we with".split(" "),
);

function toWords(text: string): Set<string> {
  const words = text.toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
  // Dropping a final "s" lets "streetlights" match "streetlight".
  return new Set(words.filter((word) => !COMMON_WORDS.has(word)).map((word) => word.replace(/(?<=\p{L}{3})s$/u, "")));
}

/** 0 = no words in common, 1 = the same words. */
export function similarity(a: string, b: string): number {
  const wordsA = toWords(a);
  const wordsB = toWords(b);
  if (wordsA.size === 0 || wordsB.size === 0) return 0;
  const shared = [...wordsA].filter((word) => wordsB.has(word)).length;
  return (2 * shared) / (wordsA.size + wordsB.size);
}

type Comparable = Pick<Complaint, "trackingCode" | "title" | "description" | "location" | "category" | "createdAt">;

/** Finds earlier, still open complaints that look like the same problem. It only flags them for an admin. */
export async function findPossibleDuplicates(complaint: Comparable): Promise<Complaint["possibleDuplicates"]> {
  const oldest = new Date(complaint.createdAt.getTime() - LOOK_BACK_DAYS * 24 * 60 * 60 * 1000);
  const { category } = complaint;

  const candidates = await ComplaintModel.find({
    trackingCode: { $ne: complaint.trackingCode },
    createdAt: { $gte: oldest, $lte: complaint.createdAt },
    status: { $in: ["submitted", "in_review", "in_progress"] },
    // "other" and missing categories are too vague to rule anything out. (null also matches "not set".)
    ...(category && category !== "other" ? { category: { $in: [category, "other", null] } } : {}),
  })
    .sort({ createdAt: -1 })
    .limit(MAX_CANDIDATES)
    .select("trackingCode title description location")
    .lean();

  return candidates
    .map((other) => ({
      trackingCode: other.trackingCode,
      location: similarity(complaint.location, other.location),
      text: similarity(`${complaint.title} ${complaint.description}`, `${other.title} ${other.description}`),
    }))
    .filter((match) => match.location >= MIN_LOCATION_SIMILARITY && match.text >= MIN_TEXT_SIMILARITY)
    .map(({ trackingCode, location, text }) => ({
      trackingCode,
      similarity: Math.round(((location + text) / 2) * 100) / 100,
    }))
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, 5);
}
