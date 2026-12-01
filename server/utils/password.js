import bcrypt from "bcrypt";
import { AUTH_CONFIG } from "../config/auth.js";

export function passwordProblem(password) {
  if (typeof password !== "string") {
    return "Password is required.";
  }

  if (password.length < AUTH_CONFIG.PASSWORD_MIN_LENGTH) {
    return "Password must be at least 8 characters.";
  }

  if (
    Buffer.byteLength(password, "utf8") >
    AUTH_CONFIG.PASSWORD_MAX_BYTES
  ) {
    return "Password must not exceed 72 bytes.";
  }

  if (!/[0-9]/.test(password)) {
    return "Password must include at least one number.";
  }

  if (!/[A-Za-z]/.test(password)) {
    return "Password must include at least one letter.";
  }

  return null;
}

export async function hashPassword(password) {
  return bcrypt.hash(
    password,
    AUTH_CONFIG.BCRYPT_ROUNDS
  );
}

export async function verifyPassword(password, passwordHash) {
  return bcrypt.compare(password, passwordHash);
}
