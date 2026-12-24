import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const derive = promisify(scrypt);
export const passwordMin = 14;
export const passwordMax = 128;

export function ownerMatches(actual:unknown,configured:string|undefined) {
  const expected = configured?.trim().toLowerCase();
  return Boolean(expected && expected.includes("@") && typeof actual === "string" && actual.trim().toLowerCase() === expected);
}

export function validPassword(password:unknown):password is string {
  return typeof password === "string" && password.length >= passwordMin && password.length <= passwordMax;
}

export function setupCodeMatches(code:string,expected:string|undefined) {
  if (code.length > 128 || !expected || !/^[a-f0-9]{64}$/i.test(expected)) return false;
  return timingSafeEqual(createHash("sha256").update(code.trim()).digest(),Buffer.from(expected,"hex"));
}

export async function makePasswordHash(password:string) {
  const salt = randomBytes(24).toString("hex");
  const key = await derive(password,salt,64) as Buffer;
  return salt+":"+key.toString("hex");
}

export async function passwordMatches(password:string,stored:string) {
  if (password.length > passwordMax || !/^[a-f0-9]{48}:[a-f0-9]{128}$/.test(stored)) return false;
  const [salt,expected] = stored.split(":");
  const key = await derive(password,salt,64) as Buffer;
  return timingSafeEqual(key,Buffer.from(expected,"hex"));
}

/** A recovery secret is 32 random bytes encoded as hex, usable for at most 24 hours. */
export function recoveryDigest(expected:string|undefined,expires:string|undefined,now=Date.now()) {
  const expiry = Date.parse(expires ?? "");
  if (!expected || !/^[a-f0-9]{64}$/i.test(expected) || !Number.isFinite(expiry) ||
      expiry <= now || expiry > now+86_400_000) return undefined;
  return expected.toLowerCase();
}

export function recoveryCodeMatches(code:string,expected:string|undefined) {
  return /^[a-f0-9]{64}$/i.test(code.trim()) && setupCodeMatches(code,expected);
}
