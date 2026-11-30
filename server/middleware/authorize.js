import AppError from "../utils/AppError.js";

export default function authorize(...allowedRoles) {
  return function (req, res, next) {
    if (!req.user) {
      return next(
        new AppError(
          "Authentication is required.",
          401,
          "AUTHENTICATION_REQUIRED"
        )
      );
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError(
          "You do not have permission to perform this action.",
          403,
          "FORBIDDEN"
        )
      );
    }

    next();
  };
}
