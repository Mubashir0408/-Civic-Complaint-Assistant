import type { Request, Response } from "express";
import { newComplaintSchema, trackingCodeSchema } from "../schemas/complaint.schema.js";
import { parseInput } from "../schemas/parse.js";
import { submitComplaint, trackComplaint } from "../services/complaint.service.js";

export async function postComplaint(req: Request, res: Response): Promise<void> {
  const complaint = await submitComplaint(parseInput(newComplaintSchema, req.body));
  res.status(201).json({ trackingCode: complaint.trackingCode, status: complaint.status });
}

export async function getTrackedComplaint(req: Request, res: Response): Promise<void> {
  res.json(await trackComplaint(parseInput(trackingCodeSchema, req.params.code)));
}
