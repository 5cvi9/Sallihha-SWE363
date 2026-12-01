import User from "../models/User.js";
import Category from "../models/Category.js";
import ActivationToken from "../models/ActivationToken.js";

import AppError from "../utils/AppError.js";
import {
    hashPassword,
    verifyPassword,
} from "../utils/password.js";
import { generateToken, hashToken } from "../utils/token.js";
import { AUTH_CONFIG } from "../config/auth.js";

import Session from "../models/Session.js";

// Return safe user data without sensitive fields.
export function sanitizeUser(user) {
    return {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        status: user.status,
        categoryIds: user.categoryIds.map(
            (id) => id.toString()
        ),
        bio: user.bio,
        city: user.city,
        joinedAt: user.joinedAt,
    };
}

// Register a new customer or freelancer.
export async function registerUser(input) {
    if (!["customer", "freelancer"].includes(input.role)) {
        throw new AppError(
            "Invalid account type.",
            400,
            "INVALID_ROLE"
        );
    }

    const existingUser = await User.findOne({
        email: input.email,
    });

    if (existingUser) {
        throw new AppError(
            "An account with this email already exists.",
            409,
            "EMAIL_ALREADY_EXISTS",
            {
                email: "This email is already registered.",
            }
        );
    }

    // Verify freelancer repair categories.
    if (input.role === "freelancer") {
        const validCategories = await Category.countDocuments({
            _id: { $in: input.categoryIds },
            active: true,
        });

        if (
            input.categoryIds.length === 0 ||
            validCategories !== input.categoryIds.length
        ) {
            throw new AppError(
                "Select valid and active repair categories.",
                400,
                "INVALID_CATEGORIES",
                {
                    categoryIds: "One or more categories are unavailable.",
                }
            );
        }
    }

    const passwordHash = await hashPassword(input.password);

    let user;

    try {
        user = await User.create({
            name: input.name,
            email: input.email,
            phone: input.phone,
            passwordHash,
            role: input.role,
            status: "Pending Activation",
            categoryIds:
                input.role === "freelancer"
                    ? input.categoryIds
                    : [],
        });
    } catch (error) {
        if (error.code === 11000 && error.keyPattern?.email) {
            throw new AppError(
                "An account with this email already exists.",
                409,
                "EMAIL_ALREADY_EXISTS"
            );
        }

        throw error;
    }

    // Generate a secure activation token.
    const activationToken = generateToken();

    try {
        await ActivationToken.create({
            userId: user._id,
            tokenHash: hashToken(activationToken),
            expiresAt: new Date(
                Date.now() +
                AUTH_CONFIG.ACTIVATION_TOKEN_LIFETIME_MS
            ),
        });
    } catch (error) {
        await User.deleteOne({
            _id: user._id,
            status: "Pending Activation",
        });

        throw error;
    }

    return {
        user: sanitizeUser(user),
        activationToken,
    };
}

// Activate a registered account.
export async function activateAccount(token) {
    if (
        typeof token !== "string" ||
        !/^[a-f0-9]{64}$/.test(token)
    ) {
        throw new AppError(
            "Invalid activation token.",
            400,
            "INVALID_ACTIVATION_TOKEN"
        );
    }

    const now = new Date();

    const activation = await ActivationToken.findOneAndUpdate(
        {
            tokenHash: hashToken(token),
            expiresAt: { $gt: now },
            usedAt: null,
        },
        {
            $set: { usedAt: now },
        },
        {
            new: true,
        }
    );

    if (!activation) {
        throw new AppError(
            "This activation link is invalid, expired, or already used.",
            400,
            "INVALID_ACTIVATION_TOKEN"
        );
    }

    try {
        const user = await User.findOneAndUpdate(
            {
                _id: activation.userId,
                status: "Pending Activation",
            },
            {
                $set: { status: "Active" },
            },
            {
                new: true,
                runValidators: true,
            }
        );

        if (!user) {
            throw new AppError(
                "This account cannot be activated.",
                409,
                "ACCOUNT_ACTIVATION_NOT_ALLOWED"
            );
        }

        return sanitizeUser(user);
    } catch (error) {
        await ActivationToken.updateOne(
            {
                _id: activation._id,
                usedAt: now,
            },
            {
                $set: { usedAt: null },
            }
        );

        throw error;
    }
}

export async function resendActivation(email) {
    const user = await User.findOne({
        email,
        status: "Pending Activation",
    });

    if (!user) {
        return null;
    }

    const activationToken = generateToken();
    const now = new Date();

    // Limit activation email requests to once per minute.
    const existingToken = await ActivationToken.findOne({
        userId: user._id,
    });

    if (
        existingToken &&
        now - existingToken.updatedAt < 60 * 1000
    ) {
        return null;
    }

    try {
        await ActivationToken.findOneAndUpdate(
            {
                userId: user._id,
                $or: [
                    {
                        updatedAt: {
                            $lte: new Date(now.getTime() - 60000),
                        },
                    },
                    { updatedAt: { $exists: false } },
                ],
            },
            {
                $set: {
                    tokenHash: hashToken(activationToken),
                    expiresAt: new Date(
                        now.getTime() +
                        AUTH_CONFIG.ACTIVATION_TOKEN_LIFETIME_MS
                    ),
                    usedAt: null,
                },
            },
            {
                upsert: true,
                new: true,
                runValidators: true,
            }
        );
    } catch (error) {
        if (error.code === 11000) {
            return null;
        }

        throw error;
    }

    return {
        user: sanitizeUser(user),
        activationToken,
    };
}

export async function loginUser(input) {
    const user = await User.findOne({
        email: input.email,
    }).select("+passwordHash");

    if (
        !user ||
        !(await verifyPassword(
            input.password,
            user.passwordHash
        ))
    ) {
        throw new AppError(
            "Incorrect email or password.",
            401,
            "INVALID_CREDENTIALS"
        );
    }

    if (user.status === "Pending Activation") {
        throw new AppError(
            "Please activate your account before logging in.",
            403,
            "ACCOUNT_NOT_ACTIVATED"
        );
    }

    if (user.status === "Suspended") {
        throw new AppError(
            "Your account has been suspended.",
            403,
            "ACCOUNT_SUSPENDED"
        );
    }

    if (user.status !== "Active") {
        throw new AppError(
            "Your account is not active.",
            403,
            "ACCOUNT_INACTIVE"
        );
    }

    const sessionToken = generateToken();
    const now = new Date();

    const absoluteExpiresAt = new Date(
        now.getTime() +
        AUTH_CONFIG.SESSION_MAX_LIFETIME_MS
    );

    const expiresAt = new Date(
        Math.min(
            now.getTime() +
            AUTH_CONFIG.SESSION_IDLE_TIMEOUT_MS,
            absoluteExpiresAt.getTime()
        )
    );

    await Session.create({
        userId: user._id,
        tokenHash: hashToken(sessionToken),
        lastActivity: now,
        expiresAt,
        absoluteExpiresAt,
    });

    return {
        user: sanitizeUser(user),
        sessionToken,
        expiresAt,
        absoluteExpiresAt,
    };
}

export async function logoutUser(token) {
    if (
        typeof token !== "string" ||
        !/^[a-f0-9]{64}$/.test(token)
    ) {
        return;
    }

    await Session.deleteOne({
        tokenHash: hashToken(token),
    });
}
