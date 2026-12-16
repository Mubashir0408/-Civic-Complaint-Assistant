import type { NextFunction, Request, Response } from "express";

/** Throw this anywhere in a request to send a chosen status and a message that is safe to show. */
export class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "HttpError";
  }
}

export function apiNotFound(req: Request): never {
  throw new HttpError(404, `No API route for ${req.method} ${req.baseUrl}${req.path}`);
}

/** Express recognises an error handler by its four parameters, so keep all of them. */
export function errorHandler(error: unknown, _req: Request, res: Response, next: NextFunction): void {
  if (res.headersSent) {
    next(error);
    return;
  }

  const { status, message } = toClientError(error);
  if (status >= 500) console.error("Unexpected error:", error);
  res.status(status).json({ error: { message } });
}

function toClientError(error: unknown): { status: number; message: string } {
  if (error instanceof HttpError) return { status: error.status, message: error.message };

  // Errors from express.json() carry a "type" that says what was wrong with the request body.
  const type = error instanceof Error && "type" in error ? error.type : undefined;
  if (type === "entity.parse.failed") return { status: 400, message: "Request body is not valid JSON" };
  if (type === "entity.too.large") return { status: 413, message: "Request body is too large" };

  // Never send internal details to the browser.
  return { status: 500, message: "Something went wrong. Please try again." };
}
