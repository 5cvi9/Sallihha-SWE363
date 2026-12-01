import { Router } from "express";
import mongoose from "mongoose";

import authenticate from "../middleware/authenticate.js";
import AppError from "../utils/AppError.js";

import {
  listNotifications,
  markRead,
  markAllRead,
} from "../controllers/notificationController.js";

const router = Router();

router.use(authenticate);

router.get("/", listNotifications);

router.patch("/read-all", markAllRead);

router.patch(
  "/:id/read",
  (req, res, next) => {
    if (!mongoose.isObjectIdOrHexString(req.params.id)) {
      return next(
        new AppError(
          "Invalid notification identifier.",
          400,
          "INVALID_ID"
        )
      );
    }

    next();
  },
  markRead
);

export default router;
