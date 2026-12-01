import { AUTH_CONFIG } from "./auth.js";

export const SESSION_COOKIE_NAME = "sallihha_session";

export const COOKIE_OPTIONS = Object.freeze({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict",
  path: "/",
});

export const SESSION_COOKIE_OPTIONS = Object.freeze({
  ...COOKIE_OPTIONS,
  maxAge: AUTH_CONFIG.SESSION_MAX_LIFETIME_MS,
});
