import { z } from "zod";

const envSchema = z.object({
  // Defaults to production so that a deployment which forgets it still gets secure cookies.
  NODE_ENV: z.enum(["development", "production"]).default("production"),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  MONGODB_URI: z
    .string("is required")
    .regex(/^mongodb(\+srv)?:\/\/.+/, "must start with mongodb+srv:// or mongodb://"),
  SESSION_SECRET: z.string("is required").min(32, "must be at least 32 characters"),
  AI_MODEL: z.string().min(1, "must not be empty").default("claude-opus-5-5"),
  // Optional: without it, complaints are still saved but not analyzed.
  ANTHROPIC_API_KEY: z.string().trim().optional(),
  ADMIN_USERNAME: z.string().min(1, "must not be empty").default("admin"),
  ADMIN_PASSWORD_HASH: z
    .string("is missing: run npm run hash-password and paste the result")
    .regex(/^scrypt:[0-9a-f]{32}:[0-9a-f]{128}$/, "is not set: run npm run hash-password and paste the result"),
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
  console.error("Invalid settings. Check backend/.env (see .env.example):");
  for (const issue of result.error.issues) {
    // Print only the name and the problem, never the value, because it may be a secret.
    console.error(`  - ${issue.path.join(".")} ${issue.message}`);
  }
  process.exit(1);
}

export const env = result.data;
