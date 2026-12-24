import assert from "node:assert/strict";
import { scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { createLegacyPasswordRecord, verifyLegacyPassword, PASSWORD_KEY_LENGTH, PASSWORD_SCRYPT } from "../workers/yol-api/src/password.js";

const scrypt = promisify(scryptCallback);
const password = "YOL-legacy-compatible-test-password!";
const salt = Buffer.from("00112233445566778899aabbccddeeff", "hex");

// Independently derive a fixture using the exact current server parameters.
const expectedHash = Buffer.from(await scrypt(password, salt, PASSWORD_KEY_LENGTH, PASSWORD_SCRYPT));
const legacyAccount = { salt: salt.toString("base64"), passwordHash: expectedHash.toString("base64") };

assert.equal(await verifyLegacyPassword(password, legacyAccount), true);
assert.equal(await verifyLegacyPassword("incorrect-password", legacyAccount), false);
assert.equal(await verifyLegacyPassword(password, { salt: "bad", passwordHash: "bad" }), false);

const created = await createLegacyPasswordRecord(password, salt);
assert.equal(created.salt, legacyAccount.salt);
assert.equal(created.passwordHash, legacyAccount.passwordHash);
assert.equal(await verifyLegacyPassword(password, created), true);
assert.equal(await verifyLegacyPassword(password, { ...created, passwordHash: Buffer.alloc(32).toString("base64") }), false);

console.log("Worker legacy scrypt format compatibility test passed (Node runtime only; not a Cloudflare CPU/runtime test).");
