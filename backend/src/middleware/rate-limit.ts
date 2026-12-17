import { rateLimit } from "express-rate-limit";
import { HttpError } from "./errors.js";

function limitPerQuarterHour(limit: number, options: { skipSuccessfulRequests?: boolean } = {}) {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    ...options,
    handler: (_req, _res, next) => next(new HttpError(429, "Too many attempts. Please wait a few minutes and try again.")),
  });
}

/** Stops spam and runaway AI costs. */
export const submitLimiter = limitPerQuarterHour(20);
/** Stops people guessing tracking codes. */
export const trackLimiter = limitPerQuarterHour(100);
/** Stops password guessing. Only failed logins count. */
export const loginLimiter = limitPerQuarterHour(10, { skipSuccessfulRequests: true });
