import AppError from "../utils/AppError.js";

export function validateReview(req, res, next) {
  const input = req.body || {};
  const errors = {};

  const rating = input.rating;

  const text =
    typeof input.text === "string"
      ? input.text.trim()
      : "";

  if (
    !Number.isInteger(rating) ||
    rating < 1 ||
    rating > 5
  ) {
    errors.rating = "Choose a rating from 1 to 5.";
  }

  if (
    input.text !== undefined &&
    typeof input.text !== "string"
  ) {
    errors.text = "Invalid review text.";
  } else if (text.length > 500) {
    errors.text =
      "Review must be 500 characters or fewer.";
  }

  if (Object.keys(errors).length > 0) {
    return next(
      new AppError(
        "Please check the submitted data.",
        400,
        "VALIDATION_ERROR",
        errors
      )
    );
  }

  req.validatedBody = {
    rating,
    text,
  };

  next();
}
