import { rateLimit } from "express-rate-limit";

function createLimiter(windowMs, limit, message) {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,

    handler: (req, res) => {
      return res.status(429).json({
        success: false,
        error: {
          code: "RATE_LIMIT_EXCEEDED",
          message,
        },
      });
    },
  });
}

export const loginLimiter = createLimiter(
  15 * 60 * 1000,
  10,
  "Too many login attempts. Please try again later."
);

export const registrationLimiter = createLimiter(
  60 * 60 * 1000,
  10,
  "Too many registration attempts. Please try again later."
);

export const activationLimiter = createLimiter(
  15 * 60 * 1000,
  20,
  "Too many activation attempts. Please try again later."
);

export const resendLimiter = createLimiter(
  15 * 60 * 1000,
  5,
  "Too many activation email requests. Please try again later."
);
