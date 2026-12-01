import AppError from "../utils/AppError.js";

export const STAGES = Object.freeze([
  "Diagnosis Confirmed",
  "In Repair",
  "Ready for Pickup",
]);

export const CUSTOMER_OUTCOMES = Object.freeze([
  "Returned to Customer",
  "Donated",
  "Reused for Parts",
  "Recycled",
]);

export function validateStageUpdate(req, res, next) {
  const input = req.body || {};
  const errors = {};

  if (!STAGES.includes(input.stage)) {
    errors.stage = "Select a valid repair stage.";
  }

  const note =
    typeof input.note === "string"
      ? input.note.trim()
      : "";

  if (
    input.note !== undefined &&
    typeof input.note !== "string"
  ) {
    errors.note = "Invalid progress note.";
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
    stage: input.stage,
    note,
  };

  next();
}

export function validateCustomerOutcome(req, res, next) {
  const outcome = req.body?.outcome;

  if (!CUSTOMER_OUTCOMES.includes(outcome)) {
    return next(
      new AppError(
        "Choose one of the available outcomes.",
        400,
        "VALIDATION_ERROR",
        {
          outcome: "Select a valid device outcome.",
        }
      )
    );
  }

  req.validatedBody = { outcome };

  next();
}
