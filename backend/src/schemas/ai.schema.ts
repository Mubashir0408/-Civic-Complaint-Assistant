import { z } from "zod";
import { CATEGORIES, PRIORITIES } from "../constants.js";

/** The exact shape Claude must return. The SDK sends it with the request and checks the reply against it. */
export const aiAnalysisSchema = z.object({
  category: z.enum(CATEGORIES),
  priority: z.enum(PRIORITIES),
  summary: z.string().describe("One or two neutral sentences, with no personal details"),
  priorityReason: z.string().describe("One sentence explaining the priority"),
  keyDetails: z.array(z.string()).describe("Up to five short facts taken from the complaint"),
  suggestedDepartment: z.string().describe("A generic type of department, such as 'Roads and highways'"),
});

export type AiAnalysisResult = z.infer<typeof aiAnalysisSchema>;
