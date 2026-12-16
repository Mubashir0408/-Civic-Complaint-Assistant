import type { Request, Response } from "express";
import { isDatabaseHealthy } from "../config/db.js";

export async function getHealth(_req: Request, res: Response): Promise<void> {
  const databaseUp = await isDatabaseHealthy();

  // 503 = "Service Unavailable", so monitoring tools notice without reading the body.
  res.status(databaseUp ? 200 : 503).json({
    status: databaseUp ? "ok" : "degraded",
    database: databaseUp ? "connected" : "disconnected",
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  });
}
