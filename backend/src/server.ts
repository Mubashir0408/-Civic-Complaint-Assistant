import { createApp } from "./app.js";
import { connectDatabase, disconnectDatabase } from "./config/db.js";
import { env } from "./config/env.js";
import { ComplaintModel } from "./models/complaint.model.js";

try {
  await connectDatabase();
  await ComplaintModel.init(); // builds indexes, including the one that keeps tracking codes unique
} catch (error) {
  console.error("Could not connect to MongoDB:", error instanceof Error ? error.message : error);
  console.error("Check MONGODB_URI in backend/.env and Network Access in MongoDB Atlas.");
  process.exit(1);
}

if (!env.ANTHROPIC_API_KEY) {
  console.warn("ANTHROPIC_API_KEY is empty: complaints will be saved without AI analysis.");
}

const server = createApp().listen(env.PORT, (error) => {
  if (error) {
    console.error(`Could not start on port ${env.PORT}:`, error.message);
    process.exit(1);
  }
  console.log(`CivicFix running at http://localhost:${env.PORT} (${env.NODE_ENV})`);
});

function shutDown(): void {
  server.close(async () => {
    await disconnectDatabase();
    process.exit(0);
  });
}

process.on("SIGINT", shutDown);
process.on("SIGTERM", shutDown);
