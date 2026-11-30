import { Router } from "express";
import mongoose from "mongoose";

import authenticate from "../middleware/authenticate.js";
import authorize from "../middleware/authorize.js";

import AppError from "../utils/AppError.js";

import {
  listFreelancerReviews,
} from "../controllers/reviewController.js";

import {
  getPublicProfile,
} from "../controllers/freelancerController.js";

const router = Router();

function validateFreelancerId(req, res, next) {
  if (!mongoose.isObjectIdOrHexString(req.params.id)) {
    return next(
      new AppError(
        "Invalid freelancer identifier.",
        400,
        "INVALID_ID"
      )
    );
  }

  next();
}

// Retrieve freelancer reviews.
router.get(
  "/:id/reviews",
  authenticate,
  validateFreelancerId,
  listFreelancerReviews
);

// Retrieve the public freelancer profile.
router.get(
  "/:id",
  authenticate,
  authorize("customer"),
  validateFreelancerId,
  getPublicProfile
);

export default router;
