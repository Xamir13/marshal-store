import { createHash, randomBytes, scryptSync, timingSafeEqual } from "crypto";

/**
 * Password hashing — Node crypto scrypt (memory-hard KDF, N=16384).
 * Storage format: scrypt$N$<salt-hex>$<hash-hex>
 * Never store or log plaintext passwords.
 */
const KEY_LEN = 64;
const SCRYPT_N = 16384;

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, KEY_LEN, {
    N: SCRYPT_N,
    r: 8,
    p: 1,
  }).toString("hex");
  return `scrypt$${SCRYPT_N}$${salt}$${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  try {
    const parts = stored.split("$");
    if (parts.length !== 4 || parts[0] !== "scrypt") return false;
    const n = parseInt(parts[1], 10);
    const salt = parts[2];
    const expected = Buffer.from(parts[3], "hex");
    const candidate = scryptSync(password, salt, expected.length, {
      N: n,
      r: 8,
      p: 1,
    });
    return timingSafeEqual(expected, candidate);
  } catch {
    return false;
  }
}

export function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

export function generateToken(): string {
  return randomBytes(32).toString("base64url");
}

export function generateRequestCode(prefix: string): string {
  const rand = randomBytes(3).toString("hex").toUpperCase();
  return `${prefix}-${rand}${Date.now().toString(36).slice(-3).toUpperCase()}`;
}
