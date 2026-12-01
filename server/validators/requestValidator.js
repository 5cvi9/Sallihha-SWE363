import mongoose from "mongoose";
import AppError from "../utils/AppError.js";

export function validateCreateRequest(req, res, next) {
  const input = req.body || {};
  const errors = {};

  const categoryId =
    typeof input.categoryId === "string"
      ? input.categoryId.trim()
      : "";

  const title =
    typeof input.title === "string"
      ? input.title.trim()
      : "";

  const deviceModel =
    typeof input.deviceModel === "string"
      ? input.deviceModel.trim()
      : "";

  const description =
    typeof input.description === "string"
      ? input.description.trim()
      : "";

  if (
    !categoryId ||
    !mongoose.isObjectIdOrHexString(categoryId)
  ) {
    errors.categoryId = "Select a valid device category.";
  }

  if (!title) {
    errors.title = "Give your request a short title.";
  } else if (title.length > 80) {
    errors.title =
      "Title must be 80 characters or fewer.";
  }

  if (
    input.deviceModel !== undefined &&
    typeof input.deviceModel !== "string"
  ) {
    errors.deviceModel = "Invalid device model.";
  } else if (deviceModel.length > 60) {
    errors.deviceModel =
      "Device model must be 60 characters or fewer.";
  }

  if (description.length < 20) {
    errors.description =
      "Describe the problem in at least 20 characters.";
  } else if (description.length > 1000) {
    errors.description =
      "Description must be 1000 characters or fewer.";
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
    categoryId,
    title,
    deviceModel,
    description,
  };

  next();
}

export function validateRequestId(req, res, next) {
  if (
    typeof req.params.id !== "string" ||
    !mongoose.isObjectIdOrHexString(req.params.id)
  ) {
    return next(
      new AppError(
        "Invalid repair request identifier.",
        400,
        "INVALID_ID"
      )
    );
  }

  next();
}
