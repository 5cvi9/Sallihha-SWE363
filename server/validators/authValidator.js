import mongoose from "mongoose";
import AppError from "../utils/AppError.js";
import { passwordProblem } from "../utils/password.js";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateRegistration(req, res, next) {
    const input = req.body;

    if (!input || typeof input !== "object" || Array.isArray(input)) {
        return next(
            new AppError(
                "Invalid registration data.",
                400,
                "VALIDATION_ERROR"
            )
        );
    }

    const errors = {};

    const name =
        typeof input.name === "string"
            ? input.name.trim()
            : "";

    const email =
        typeof input.email === "string"
            ? input.email.trim().toLowerCase()
            : "";

    const phone =
        typeof input.phone === "string"
            ? input.phone.trim()
            : "";

    const role = input.role;

    if (!name) {
        errors.name = "Full name is required.";
    } else if (name.length > 100) {
        errors.name = "Name must be 100 characters or fewer.";
    }

    if (!email) {
        errors.email = "Email is required.";
    } else if (!EMAIL_RE.test(email) || email.length > 254) {
        errors.email = "Enter a valid email address.";
    }

    const phoneDigits = phone.replace(/\D/g, "");

    if (!phone) {
        errors.phone = "Phone number is required.";
    } else if (
        !/^\+?[0-9\s-]+$/.test(phone) ||
        phoneDigits.length < 8 ||
        phoneDigits.length > 15 ||
        phone.length > 16
    ) {
        errors.phone = "Enter a valid phone number.";
    }

    const passwordError = passwordProblem(input.password);

    if (passwordError) {
        errors.password = passwordError;
    }

    if (input.confirmPassword !== input.password) {
        errors.confirmPassword = "Passwords do not match.";
    }

    if (!["customer", "freelancer"].includes(role)) {
        errors.role = "Select a valid account type.";
    }

    let categoryIds = [];

    if (role === "freelancer") {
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
            errors.categoryIds = "Invalid repair category.";
        } else {
            categoryIds = [
                ...new Set(
                    input.categoryIds.map((id) => id.toLowerCase())
                ),
            ];
        }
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
        email,
        phone,
        password: input.password,
        role,
        categoryIds,
    };

    next();
}

export function validateLogin(req, res, next) {
    const input = req.body;

    if (
        !input ||
        typeof input !== "object" ||
        Array.isArray(input)
    ) {
        return next(
            new AppError(
                "Invalid login data.",
                400,
                "VALIDATION_ERROR"
            )
        );
    }

    const errors = {};

    const email =
        typeof input.email === "string"
            ? input.email.trim().toLowerCase()
            : "";

    const password = input.password;

    if (!email) {
        errors.email = "Email is required.";
    } else if (
        !EMAIL_RE.test(email) ||
        email.length > 254
    ) {
        errors.email = "Enter a valid email address.";
    }

    if (
        typeof password !== "string" ||
        password.length === 0
    ) {
        errors.password = "Password is required.";
    } else if (
        Buffer.byteLength(password, "utf8") > 72
    ) {
        errors.password =
            "Password must not exceed 72 bytes.";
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
        email,
        password,
    };

    next();
}
