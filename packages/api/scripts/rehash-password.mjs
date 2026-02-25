/**
 * One-time script to re-hash a password with 100k PBKDF2 iterations
 * (compatible with Cloudflare Workers' Web Crypto limit).
 *
 * Usage: node scripts/rehash-password.mjs <email> <password>
 *
 * Outputs the SQL UPDATE statement to run in Neon's SQL Editor.
 */
import { pbkdf2, randomBytes } from "node:crypto";

const email = process.argv[2];
const password = process.argv[3];

if (!email || !password) {
  console.error("Usage: node scripts/rehash-password.mjs <email> <password>");
  process.exit(1);
}

const iterations = 100000;
const salt = randomBytes(12);
const keyLen = 32; // SHA-256 output

pbkdf2(password, salt, iterations, keyLen, "sha256", (err, derivedKey) => {
  if (err) { console.error(err); process.exit(1); }

  const saltB64 = salt.toString("base64");
  const hashB64 = derivedKey.toString("base64");
  const storedHash = `pbkdf2_sha256$${iterations}$${saltB64}$${hashB64}`;

  console.log("\n--- New password hash ---");
  console.log(storedHash);
  console.log("\n--- SQL to run in Neon SQL Editor (https://console.neon.tech) ---");
  console.log(`UPDATE auth_user SET password = '${storedHash}' WHERE email = '${email}';`);
  console.log("\nAfter running the SQL, login will work with Workers.\n");
});
