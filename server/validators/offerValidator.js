import mongoose from "mongoose";
import AppError from "../utils/AppError.js";

export function validateCreateOffer(req, res, next) {
  const input = req.body || {};
  const errors = {};

  const price = input.price;

  const note =
    typeof input.note === "string"
      ? input.note.trim()
      : "";

  if (
    typeof price !== "number" ||
    !Number.isFinite(price) ||
    price < 0.01 ||
    price > 100000
  ) {
    errors.price =
      "Enter a price between 0.01 and 100000 SAR.";
  }

  if (
    input.note !== undefined &&
    typeof input.note !== "string"
  ) {
    errors.note = "Invalid offer note.";
  } else if (note.length > 500) {
    errors.note =
      "Note must be 500 characters or fewer.";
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
    price: Math.round(price * 100) / 100,
    note,
  };

  next();
}

export function validateOfferId(req, res, next) {
  if (!mongoose.isObjectIdOrHexString(req.params.id)) {
    return next(
      new AppError(
        "Invalid offer identifier.",
        400,
        "INVALID_ID"
      )
    );
  }

  next();
}
