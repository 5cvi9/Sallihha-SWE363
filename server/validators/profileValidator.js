import mongoose from "mongoose";
import AppError from "../utils/AppError.js";

export function validateProfileUpdate(req, res, next) {
  const input = req.body || {};
  const errors = {};

  const name =
    typeof input.name === "string"
      ? input.name.trim()
      : "";

  const phone =
    typeof input.phone === "string"
      ? input.phone.trim()
      : "";

  const city =
    typeof input.city === "string"
      ? input.city.trim()
      : "";

  const bio =
    typeof input.bio === "string"
      ? input.bio.trim()
      : "";

  if (!name || name.length > 100) {
    errors.name =
      "Enter a full name between 1 and 100 characters.";
  }

  if (!/^\+?[0-9\s-]{8,15}$/.test(phone)) {
    errors.phone = "Enter a valid phone number.";
  }

  if (
    (input.city !== undefined &&
      typeof input.city !== "string") ||
    city.length > 100
  ) {
    errors.city =
      "City must be 100 characters or fewer.";
  }

  if (
    (input.bio !== undefined &&
      typeof input.bio !== "string") ||
    bio.length > 400
  ) {
    errors.bio =
      "Bio must be 400 characters or fewer.";
  }

  let categoryIds = [];

  if (
    !Array.isArray(input.categoryIds) ||
    input.categoryIds.length === 0
  ) {
    errors.categoryIds =
      "Select at least one repair category.";
  } else if (
    !input.categoryIds.every(
      (id) =>
        typeof id === "string" &&
        mongoose.isObjectIdOrHexString(id)
    )
  ) {
    errors.categoryIds =
      "One or more category identifiers are invalid.";
  } else {
    categoryIds = [
      ...new Set(
        input.categoryIds.map((id) => id.toLowerCase())
      ),
    ];
  }

  const allowedFields = [
    "name",
    "phone",
    "city",
    "bio",
    "categoryIds",
  ];

  if (
    Object.keys(input).some(
      (field) => !allowedFields.includes(field)
    )
  ) {
    errors.form =
      "The request contains fields that cannot be updated.";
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
    name,
    phone,
    city,
    bio,
    categoryIds,
  };

  next();
}
