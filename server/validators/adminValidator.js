import mongoose from "mongoose";
import AppError from "../utils/AppError.js";

function rejectValidation(next, fields) {
  return next(
    new AppError(
      "Please check the submitted data.",
      400,
      "VALIDATION_ERROR",
      fields
    )
  );
}

export function validateAdminId(req, res, next) {
  if (!mongoose.isObjectIdOrHexString(req.params.id)) {
    return next(
      new AppError(
        "Invalid resource identifier.",
        400,
        "INVALID_ID"
      )
    );
  }

  next();
}

export function validateUserStatus(req, res, next) {
  const status = req.body?.status;

  if (!["Active", "Suspended"].includes(status)) {
    return rejectValidation(next, {
      status: "Choose Active or Suspended.",
    });
  }

  req.validatedBody = { status };

  next();
}

export function validateCategoryCreate(req, res, next) {
  const name =
    typeof req.body?.name === "string"
      ? req.body.name.trim()
      : "";

  if (!name || name.length > 40) {
    return rejectValidation(next, {
      name: "Enter a category name between 1 and 40 characters.",
    });
  }

  req.validatedBody = { name };

  next();
}

export function validateCategoryUpdate(req, res, next) {
  const input = req.body || {};
  const errors = {};
  const updates = {};

  if (input.name !== undefined) {
    const name =
      typeof input.name === "string"
        ? input.name.trim()
        : "";

    if (!name || name.length > 40) {
      errors.name =
        "Enter a category name between 1 and 40 characters.";
    } else {
      updates.name = name;
    }
  }

  if (input.active !== undefined) {
    if (typeof input.active !== "boolean") {
      errors.active = "Active must be a boolean.";
    } else {
      updates.active = input.active;
    }
  }

  if (
    Object.keys(updates).length === 0 &&
    Object.keys(errors).length === 0
  ) {
    errors.form = "Provide a category name or status.";
  }

  if (Object.keys(errors).length > 0) {
    return rejectValidation(next, errors);
  }

  req.validatedBody = updates;

  next();
}

export function validateModeration(req, res, next) {
  const input = req.body || {};
  const errors = {};

  const action = input.action;

  const note =
    typeof input.note === "string"
      ? input.note.trim()
      : "";

  if (
    ![
      "dismiss",
      "remove-content",
      "suspend-account",
    ].includes(action)
  ) {
    errors.action = "Choose a valid moderation action.";
  }

  if (
    input.note !== undefined &&
    typeof input.note !== "string"
  ) {
    errors.note = "Invalid decision note.";
  } else if (note.length > 1000) {
    errors.note = "Note must be 1000 characters or fewer.";
  } else if (action !== "dismiss" && note.length < 5) {
    errors.note =
      "Add a short note explaining the decision.";
  }

  if (Object.keys(errors).length > 0) {
    return rejectValidation(next, errors);
  }

  req.validatedBody = { action, note };

  next();
}
