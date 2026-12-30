import { scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(scryptCallback);
export const PASSWORD_SCRYPT = Object.freeze({
  N: 16384,
  r: 8,
  p: 1,
  maxmem: 64 * 1024 * 1024
});
export const PASSWORD_KEY_LENGTH = 64;

/**
 * Verify the exact password-hash format used by the existing Node API.
 * Stored fields remain base64 salt + base64 64-byte scrypt output.
 */
export async function verifyLegacyPassword(password, account) {
  if (typeof password !== "string" || password.length > 256 ||
      typeof account?.salt !== "string" || typeof account?.passwordHash !== "string") {
    return false;
  }
  try {
    const salt = Buffer.from(account.salt, "base64");
    const expected = Buffer.from(account.passwordHash, "base64");
    if (salt.length !== 16 || expected.length !== PASSWORD_KEY_LENGTH) return false;
    const actual = Buffer.from(await scrypt(password, salt, PASSWORD_KEY_LENGTH, PASSWORD_SCRYPT));
    return actual.length === expected.length && timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

/** Generate a hash in the unchanged legacy storage format for new accounts. */
export async function createLegacyPasswordRecord(password, salt = undefined) {
  if (typeof password !== "string" || password.length < 12 || password.length > 256) {
    throw new TypeError("Password must contain 12–256 characters");
  }
  const saltBytes = salt ? Buffer.from(salt) : Buffer.from(crypto.getRandomValues(new Uint8Array(16)));
  if (saltBytes.length !== 16) throw new TypeError("Password salt must be 16 bytes");
  const derived = await scrypt(password, saltBytes, PASSWORD_KEY_LENGTH, PASSWORD_SCRYPT);
  return {
    salt: saltBytes.toString("base64"),
    passwordHash: Buffer.from(derived).toString("base64")
  };
}
