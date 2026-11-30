import { Router } from "express";

import authenticate from "../middleware/authenticate.js";
import authorize from "../middleware/authorize.js";

import {
  validateRequestId,
} from "../validators/requestValidator.js";

import {
  validateProfileUpdate,
} from "../validators/profileValidator.js";

import {
  listRelevantRequests,
  getRelevantRequestDetails,
  listAssignedRepairs,
  getAssignedRepairDetails,
  getProfile,
  updateProfile,
} from "../controllers/freelancerController.js";

import {
  submitOffer,
  listFreelancerOffers,
  withdraw,
} from "../controllers/offerController.js";

import {
  validateCreateOffer,
  validateOfferId,
} from "../validators/offerValidator.js";

import {
  updateStage,
  complete,
  unrepairable,
} from "../controllers/repairController.js";

import {
  validateStageUpdate,
} from "../validators/repairValidator.js";

const router = Router();

// All freelancer routes require an active freelancer.
router.use(authenticate, authorize("freelancer"));

// Profile management.
router.get("/profile", getProfile);

router.patch(
  "/profile",
  validateProfileUpdate,
  updateProfile
);

// Relevant repair requests.
router.get("/requests", listRelevantRequests);

router.get(
  "/requests/:id",
  validateRequestId,
  getRelevantRequestDetails
);

// Assigned repairs.
router.get("/repairs", listAssignedRepairs);

router.get(
  "/repairs/:id",
  validateRequestId,
  getAssignedRepairDetails
);

// Offer management.
router.post(
  "/requests/:id/offers",
  validateRequestId,
  validateCreateOffer,
  submitOffer
);

router.get("/offers", listFreelancerOffers);

router.patch(
  "/offers/:id/withdraw",
  validateOfferId,
  withdraw
);

// Repair lifecycle.
router.patch(
  "/repairs/:id/stage",
  validateRequestId,
  validateStageUpdate,
  updateStage
);

router.patch(
  "/repairs/:id/complete",
  validateRequestId,
  complete
);

router.patch(
  "/repairs/:id/unrepairable",
  validateRequestId,
  unrepairable
);

export default router;
