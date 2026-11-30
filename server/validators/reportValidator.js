import mongoose from "mongoose";
import AppError from "../utils/AppError.js";

export const REPORT_REASONS = Object.freeze([
    "Inappropriate behavior",
    "Misleading or fake content",
    "Suspected fraud or scam",
    "Spam",
    "Harassment",
    "Other",
]);

export function validateReport(req, res, next) {
    const input = req.body || {};
    const errors = {};

    const targetType = input.targetType;
    const targetId = input.targetId;
    const reason = input.reason;

    const description =
        typeof input.description === "string"
            ? input.description.trim()
            : "";

    if (!["user", "request", "offer"].includes(targetType)) {
        errors.targetType = "Select a valid report target.";
    }

    if (
        typeof targetId !== "string" ||
        !mongoose.isObjectIdOrHexString(targetId)
    ) {
        errors.targetId = "Invalid report target.";
    }

    if (!REPORT_REASONS.includes(reason)) {
        errors.reason = "Choose a valid report reason.";
    }

    if (description.length < 10) {
        errors.description =
            "Describe the issue in at least 10 characters.";
    } else if (description.length > 1000) {
        errors.description =
            "Description must be 1000 characters or fewer.";
    }

    if (input.evidence !== undefined) {
        errors.evidence =
            "Evidence must be uploaded as a file.";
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
        targetType,
        targetId,
        reason,
        description,
    };

    next();
}
