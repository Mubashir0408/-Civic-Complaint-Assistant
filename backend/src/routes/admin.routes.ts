import { Router } from "express";
import { createSessionMiddleware } from "../config/session.js";
import * as admin from "../controllers/admin.controller.js";
import { loginLimiter } from "../middleware/rate-limit.js";
import { requireAdmin } from "../middleware/require-admin.js";

export function createAdminRouter(): Router {
  const router = Router();

  router.use(createSessionMiddleware());
  router.post("/login", loginLimiter, admin.login);

  // Every route below this line needs a logged-in admin.
  router.use(requireAdmin);
  router.post("/logout", admin.logout);
  router.get("/stats", admin.getStats);
  router.get("/complaints", admin.getComplaints);
  router.get("/complaints/:code", admin.getComplaint);
  router.patch("/complaints/:code", admin.patchComplaint);
  router.post("/complaints/:code/analyze", admin.postAnalysis);

  return router;
}
