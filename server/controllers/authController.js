import {
    registerUser,
    activateAccount,
    resendActivation,
    loginUser,
    sanitizeUser,
    logoutUser,
} from "../services/authService.js";

import {
    SESSION_COOKIE_NAME,
    SESSION_COOKIE_OPTIONS,
    COOKIE_OPTIONS,
} from "../config/cookie.js";

import { sendActivationEmail } from "../services/emailService.js";

export async function register(req, res, next) {
    try {
        const result = await registerUser(req.validatedBody);

        let emailSent = false;

        try {
            await sendActivationEmail(
                result.user,
                result.activationToken
            );

            emailSent = true;
        } catch (error) {
            console.error(
                "Activation email delivery failed:",
                error.code || error.name
            );
        }

        return res.status(201).json({
            success: true,
            message: emailSent
                ? "Account created successfully. Please check your email to activate your account."
                : "Account created successfully, but the activation email could not be sent. Please request a new activation email.",
            data: {
                user: result.user,
                emailSent,
            },
        });
    } catch (error) {
        next(error);
    }
}
export async function activate(req, res, next) {
    try {
        const user = await activateAccount(req.body?.token);

        return res.status(200).json({
            success: true,
            message: "Your account has been activated successfully.",
            data: { user },
        });
    } catch (error) {
        next(error);
    }
}

export async function resend(req, res, next) {
    try {
        const email =
            typeof req.body?.email === "string"
                ? req.body.email.trim().toLowerCase()
                : "";

        if (
            !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) ||
            email.length > 254
        ) {
            return res.status(400).json({
                success: false,
                error: {
                    code: "VALIDATION_ERROR",
                    message: "Enter a valid email address.",
                },
            });
        }

        const result = await resendActivation(email);

        if (result) {
            try {
                await sendActivationEmail(
                    result.user,
                    result.activationToken
                );
            } catch (error) {
                console.error(
                    "Activation email delivery failed:",
                    error.code || error.name
                );
            }
        }

        return res.status(200).json({
            success: true,
            message:
                "If an eligible account exists, an activation email will be sent.",
        });
    } catch (error) {
        next(error);
    }
}

export async function login(req, res, next) {
    try {
        const result = await loginUser(req.validatedBody);

        res.cookie(
            SESSION_COOKIE_NAME,
            result.sessionToken,
            SESSION_COOKIE_OPTIONS
        );

        res.set("Cache-Control", "no-store");

        return res.status(200).json({
            success: true,
            message: "Login successful.",
            data: {
                user: result.user,
                session: {
                    expiresAt: result.expiresAt,
                    absoluteExpiresAt: result.absoluteExpiresAt,
                },
            },
        });
    } catch (error) {
        next(error);
    }
}


export function getCurrentUser(req, res) {
    return res.status(200).json({
        success: true,
        data: {
            user: sanitizeUser(req.user),
            session: {
                expiresAt: req.session.expiresAt,
                absoluteExpiresAt:
                    req.session.absoluteExpiresAt,
            },
        },
    });
}

export async function logout(req, res, next) {
    try {
        const token = req.cookies?.[SESSION_COOKIE_NAME];

        await logoutUser(token);

        res.clearCookie(
            SESSION_COOKIE_NAME,
            COOKIE_OPTIONS
        );

        res.set("Cache-Control", "no-store");

        return res.status(200).json({
            success: true,
            message: "Logged out successfully.",
        });
    } catch (error) {
        next(error);
    }
}
