import { Router } from "express";

import {
    register,
    activate,
    resend,
    login,
    getCurrentUser,
    logout,
} from "../controllers/authController.js";

import {
    validateRegistration,
    validateLogin,
} from "../validators/authValidator.js";

import authenticate from "../middleware/authenticate.js";

import {
    loginLimiter,
    registrationLimiter,
    activationLimiter,
    resendLimiter,
} from "../middleware/rateLimiter.js";

const router = Router();

router.post(
    "/register",
    registrationLimiter,
    validateRegistration,
    register
);

router.post(
    "/activate",
    activationLimiter,
    activate
);

router.post(
    "/resend-activation",
    resendLimiter,
    resend
);

router.post(
    "/login",
    loginLimiter,
    validateLogin,
    login
);

router.get(
    "/me",
    authenticate,
    getCurrentUser
);

router.post("/logout", logout);

export default router;
