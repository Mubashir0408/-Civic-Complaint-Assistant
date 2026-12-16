import { app } from "./app.js";
import { connectDatabase, disconnectDatabase } from "./config/db.js";
import { env } from "./config/env.js";

try {
  await connectDatabase();
} catch (error) {
  console.error("Could not connect to MongoDB:", error instanceof Error ? error.message : error);
  console.error("Check MONGODB_URI in backend/.env and Network Access in MongoDB Atlas.");
  process.exit(1);
}

const server = app.listen(env.PORT, (error) => {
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
