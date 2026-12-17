import type { Request, Response } from "express";
import { env } from "../config/env.js";
import { SESSION_COOKIE_NAME, sessionCookieOptions } from "../config/session.js";
import { HttpError } from "../middleware/errors.js";
import {
  listComplaintsSchema,
  loginSchema,
  trackingCodeSchema,
  updateComplaintSchema,
} from "../schemas/complaint.schema.js";
import { parseInput } from "../schemas/parse.js";
import * as complaints from "../services/complaint.service.js";
import { verifyPassword } from "../services/password.service.js";

export async function login(req: Request, res: Response): Promise<void> {
  const { username, password } = parseInput(loginSchema, req.body);
  // Always check the password, so response time does not reveal whether the username was right.
  const passwordMatches = await verifyPassword(password, env.ADMIN_PASSWORD_HASH);
  if (!passwordMatches || username !== env.ADMIN_USERNAME) throw new HttpError(401, "Wrong username or password.");

  // A new session ID at login stops an attacker reusing one they planted earlier.
  await new Promise<void>((resolve, reject) => req.session.regenerate((error) => (error ? reject(error) : resolve())));
  req.session.adminUsername = username;
  // Wait for the session to be stored, so the next request is already logged in.
  await new Promise<void>((resolve, reject) => req.session.save((error) => (error ? reject(error) : resolve())));
  res.json({ username });
}

export async function logout(req: Request, res: Response): Promise<void> {
  await new Promise<void>((resolve, reject) => req.session.destroy((error) => (error ? reject(error) : resolve())));
  const { maxAge: _maxAge, ...cookieOptions } = sessionCookieOptions;
  res.clearCookie(SESSION_COOKIE_NAME, cookieOptions).status(204).end();
}

export async function getStats(_req: Request, res: Response): Promise<void> {
  res.json(await complaints.getStats());
}

export async function getComplaints(req: Request, res: Response): Promise<void> {
  res.json(await complaints.listComplaints(parseInput(listComplaintsSchema, req.query)));
}

export async function getComplaint(req: Request, res: Response): Promise<void> {
  res.json(await complaints.getComplaintDetails(parseInput(trackingCodeSchema, req.params.code)));
}

export async function patchComplaint(req: Request, res: Response): Promise<void> {
  const code = parseInput(trackingCodeSchema, req.params.code);
  res.json(await complaints.updateComplaint(code, parseInput(updateComplaintSchema, req.body)));
}

export async function postAnalysis(req: Request, res: Response): Promise<void> {
  res.json(await complaints.retryAnalysis(parseInput(trackingCodeSchema, req.params.code)));
}
