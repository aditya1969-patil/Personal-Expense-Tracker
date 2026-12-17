import crypto from "crypto";

// Raw token goes in the email link; only its SHA-256 hash is stored in DB.
export const createRawToken = () => crypto.randomBytes(32).toString("hex");
export const hashToken = (rawToken) =>
  crypto.createHash("sha256").update(String(rawToken)).digest("hex");
export const isExpired = (expiresAt, now = Date.now()) =>
  !expiresAt || new Date(expiresAt).getTime() <= now;
