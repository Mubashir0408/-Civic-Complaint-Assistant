import { z } from "zod";
import { CATEGORIES, PRIORITIES, STATUSES } from "../constants.js";

const category = z.enum(CATEGORIES, "Choose a category from the list");
const priority = z.enum(PRIORITIES, "Choose a priority from the list");
const status = z.enum(STATUSES, "Choose a status from the list");

const text = (label: string, min: number, max: number) =>
  z
    .string(`${label} is required`)
    .trim()
    .min(min, `${label} must be at least ${min} characters`)
    .max(max, `${label} must be ${max} characters or fewer`);

export const newComplaintSchema = z.object({
  title: text("Title", 5, 120),
  description: text("Description", 20, 2000),
  location: text("Location", 5, 200),
  category: category.optional(),
});

export const trackingCodeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^CF-[A-Z0-9]{8}$/, "Tracking codes look like CF-AB23CD45");

export const listComplaintsSchema = z.object({
  search: z.string().trim().max(100, "Search must be 100 characters or fewer").optional(),
  status: status.optional(),
  category: category.optional(),
  priority: priority.optional(),
  duplicates: z.literal("true").optional(),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
});

export const updateComplaintSchema = z
  .object({
    status: status.optional(),
    category: category.optional(),
    priority: priority.optional(),
    note: text("Note", 1, 1000).optional(),
  })
  .refine((changes) => Object.values(changes).some((value) => value !== undefined), "Nothing to update");

export const loginSchema = z.object({
  username: z.string("Username is required").min(1, "Username is required").max(100),
  password: z.string("Password is required").min(1, "Password is required").max(200),
});

export type NewComplaint = z.infer<typeof newComplaintSchema>;
export type ListComplaintsQuery = z.infer<typeof listComplaintsSchema>;
export type ComplaintChanges = z.infer<typeof updateComplaintSchema>;
