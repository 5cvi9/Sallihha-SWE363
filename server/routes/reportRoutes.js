import { Router } from "express";
import mongoose from "mongoose";

import authenticate from "../middleware/authenticate.js";
import authorize from "../middleware/authorize.js";
import AppError from "../utils/AppError.js";

import {
  validateReport,
} from "../validators/reportValidator.js";

import {
  uploadEvidence,
  validateEvidenceContent,
} from "../middleware/uploadEvidence.js";

import {
  submitReport,
  listReports,
  getEvidence,
} from "../controllers/reportController.js";

const router = Router();

router.use(authenticate);

router.post(
  "/",
  authorize("customer", "freelancer"),
  uploadEvidence,
  validateReport,
  validateEvidenceContent,
  submitReport
);

router.get(
  "/",
  authorize("customer", "freelancer"),
  listReports
);

router.get(
  "/:id/evidence/:filename",
  authorize("customer", "freelancer", "admin"),
  (req, res, next) => {
    if (!mongoose.isObjectIdOrHexString(req.params.id)) {
      return next(
        new AppError(
          "Invalid report identifier.",
          400,
          "INVALID_ID"
        )
      );
    }

    next();
  },
  getEvidence
);

export default router;
