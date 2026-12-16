import mongoose from "mongoose";
import { env } from "./env.js";

mongoose.connection.on("disconnected", () => console.warn("MongoDB disconnected"));
mongoose.connection.on("reconnected", () => console.log("MongoDB reconnected"));
mongoose.connection.on("error", (error: Error) => console.error("MongoDB error:", error.message));

export async function connectDatabase(): Promise<void> {
  await mongoose.connect(env.MONGODB_URI, { serverSelectionTimeoutMS: 10_000 });
  console.log(`MongoDB connected (database: ${mongoose.connection.name})`);
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
}

/** Sends a real ping, because a connection can look open when the server is unreachable. */
export async function isDatabaseHealthy(): Promise<boolean> {
  const { db, readyState } = mongoose.connection;
  if (!db || readyState !== mongoose.ConnectionStates.connected) return false;

  try {
    await db.command({ ping: 1 }, { timeoutMS: 3_000 });
    return true;
  } catch {
    return false;
  }
}
