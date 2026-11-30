import Session from "../models/Session.js";
import User from "../models/User.js";

import AppError from "../utils/AppError.js";
import { hashToken } from "../utils/token.js";
import { AUTH_CONFIG } from "../config/auth.js";
import { SESSION_COOKIE_NAME } from "../config/cookie.js";

export default async function authenticate(req, res, next) {
  try {
    const token = req.cookies?.[SESSION_COOKIE_NAME];

    if (
      typeof token !== "string" ||
      !/^[a-f0-9]{64}$/.test(token)
    ) {
      throw new AppError(
        "Authentication is required.",
        401,
        "AUTHENTICATION_REQUIRED"
      );
    }

    const now = new Date();

    // Find a valid, unexpired session.
    const session = await Session.findOne({
      tokenHash: hashToken(token),
      expiresAt: { $gt: now },
      absoluteExpiresAt: { $gt: now },
    });

    if (!session) {
      throw new AppError(
        "Your session is invalid or has expired.",
        401,
        "SESSION_EXPIRED"
      );
    }

    // Retrieve the current user and account status.
    const user = await User.findById(session.userId);

    if (!user || user.status !== "Active") {
      await Session.deleteMany({
        userId: session.userId,
      });

      throw new AppError(
        "Your account is not active.",
        403,
        "ACCOUNT_INACTIVE"
      );
    }

    // Refresh the inactivity timeout.
    const activityTime = new Date();

    const newExpiration = new Date(
      Math.min(
        activityTime.getTime() +
          AUTH_CONFIG.SESSION_IDLE_TIMEOUT_MS,
        session.absoluteExpiresAt.getTime()
      )
    );

    const updatedSession = await Session.findOneAndUpdate(
      {
        _id: session._id,
        expiresAt: { $gt: activityTime },
        absoluteExpiresAt: { $gt: activityTime },
      },
      {
        $max: {
          lastActivity: activityTime,
          expiresAt: newExpiration,
        },
      },
      { new: true }
    );

    if (!updatedSession) {
      throw new AppError(
        "Your session has expired.",
        401,
        "SESSION_EXPIRED"
      );
    }

    req.user = user;
    req.session = updatedSession;

    res.set("Cache-Control", "no-store");

    next();
  } catch (error) {
    next(error);
  }
}
