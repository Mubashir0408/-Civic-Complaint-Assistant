import path from "node:path";
import express from "express";
import { env } from "./config/env.js";
import { apiNotFound, errorHandler } from "./middleware/errors.js";
import { healthRouter } from "./routes/health.routes.js";

// Works from both src/ (development) and dist/ (build), which sit at the same depth.
const frontendDir = path.resolve(import.meta.dirname, "../../frontend");

export const app = express();

app.disable("x-powered-by");
// Hosting platforms handle HTTPS in front of the app. Secure cookies need Express to trust that proxy.
if (env.NODE_ENV === "production") app.set("trust proxy", 1);

app.use(express.json({ limit: "20kb" }));

app.use("/api/health", healthRouter);
app.use("/api", apiNotFound);

app.use(express.static(frontendDir));

app.use(errorHandler); // must stay last
