import { Router } from "express";
import { getTrackedComplaint, postComplaint } from "../controllers/complaint.controller.js";
import { submitLimiter, trackLimiter } from "../middleware/rate-limit.js";

export const complaintRouter = Router();

complaintRouter.post("/", submitLimiter, postComplaint);
complaintRouter.get("/track/:code", trackLimiter, getTrackedComplaint);
