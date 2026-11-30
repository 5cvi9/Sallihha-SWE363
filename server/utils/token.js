import { randomBytes, createHash } from "node:crypto";
import { AUTH_CONFIG } from "../config/auth.js";

export function generateToken() {
  return randomBytes(
    AUTH_CONFIG.TOKEN_BYTES
  ).toString("hex");
}

export function hashToken(token) {
  return createHash("sha256")
    .update(token)
    .digest("hex");
}
