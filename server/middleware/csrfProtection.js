import AppError from "../utils/AppError.js";

const SAFE_METHODS = new Set([
  "GET",
  "HEAD",
  "OPTIONS",
]);

export default function csrfProtection(req, res, next) {
  if (SAFE_METHODS.has(req.method)) {
    return next();
  }

  const allowedOrigin = process.env.CLIENT_ORIGIN;
  const origin = req.get("Origin");
  const referer = req.get("Referer");

  if (!allowedOrigin) {
    return next(
      new AppError(
        "Server security configuration is incomplete.",
        500,
        "SECURITY_CONFIGURATION_ERROR"
      )
    );
  }

  let requestOrigin = origin;

  if (!requestOrigin && referer) {
    try {
      requestOrigin = new URL(referer).origin;
    } catch {
      requestOrigin = "invalid";
    }
  }

  if (requestOrigin !== allowedOrigin) {
    return next(
      new AppError(
        "Request origin is not allowed.",
        403,
        "CSRF_VALIDATION_FAILED"
      )
    );
  }

  next();
}
