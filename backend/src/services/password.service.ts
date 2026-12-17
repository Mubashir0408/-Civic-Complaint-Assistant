import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scryptAsync = promisify<string, Buffer, number, Buffer>(scrypt);
const KEY_LENGTH = 64;

/** Result looks like "scrypt:<salt>:<hash>". The password cannot be read back from it. */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const hash = await scryptAsync(password, salt, KEY_LENGTH);
  return `scrypt:${salt.toString("hex")}:${hash.toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [, salt = "", hash = ""] = stored.split(":");
  const actual = await scryptAsync(password, Buffer.from(salt, "hex"), KEY_LENGTH);
  return timingSafeEqual(actual, Buffer.from(hash, "hex"));
}
