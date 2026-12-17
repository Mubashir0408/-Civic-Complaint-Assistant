import { createInterface } from "node:readline/promises";
import { hashPassword } from "../services/password.service.js";

const prompt = createInterface({ input: process.stdin, output: process.stdout });
const password = await prompt.question("Choose an admin password (at least 12 characters): ");
prompt.close();

if (password.length < 12) {
  console.error("Too short. Use at least 12 characters.");
  process.exit(1);
}

console.log("\nCopy this whole line into backend/.env, replacing the empty ADMIN_PASSWORD_HASH line:\n");
console.log(`ADMIN_PASSWORD_HASH=${await hashPassword(password)}`);
