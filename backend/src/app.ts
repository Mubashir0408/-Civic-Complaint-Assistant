import path from "node:path";
import express, { type Express } from "express";
import { env } from "./config/env.js";
import { apiNotFound, errorHandler } from "./middleware/errors.js";
import { createAdminRouter } from "./routes/admin.routes.js";
import { complaintRouter } from "./routes/complaint.routes.js";
import { healthRouter } from "./routes/health.routes.js";

// Works from both src/ (development) and dist/ (build), which sit at the same depth.
const frontendDir = path.resolve(import.meta.dirname, "../../frontend");

/** Call this after connecting to MongoDB, because the session store needs the database. */
export function createApp(): Express {
  const app = express();

  app.disable("x-powered-by");
  // Hosting platforms handle HTTPS in front of the app. Secure cookies need Express to trust that proxy.
  if (env.NODE_ENV === "production") app.set("trust proxy", 1);

  app.use((_req, res, next) => {
    // Only run scripts and styles from our own files, and never inside another site's frame.
    res.set("Content-Security-Policy", "default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
    res.set("X-Content-Type-Options", "nosniff");
    next();
  });

  app.use("/api", (_req, res, next) => {
    res.set("Cache-Control", "no-store"); // complaint data must not linger in browser caches
    next();
  });
  app.use(express.json({ limit: "20kb" }));

  app.use("/api/health", healthRouter);
  app.use("/api/complaints", complaintRouter);
  app.use("/api/admin", createAdminRouter());
  app.use("/api", apiNotFound);

  app.use(express.static(frontendDir));

  app.use(errorHandler); // must stay last
  return app;
}
