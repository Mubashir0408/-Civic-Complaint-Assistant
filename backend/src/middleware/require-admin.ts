import type { NextFunction, Request, Response } from "express";
import { HttpError } from "./errors.js";

declare module "express-session" {
  interface SessionData {
    adminUsername: string;
  }
}

export function requireAdmin(req: Request, _res: Response, next: NextFunction): void {
  if (!req.session.adminUsername) throw new HttpError(401, "Please log in as an administrator.");
  next();
}
