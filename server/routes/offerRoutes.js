import { Router } from "express";

import authenticate from "../middleware/authenticate.js";
import authorize from "../middleware/authorize.js";

import {
  validateOfferId,
} from "../validators/offerValidator.js";

import {
  accept,
  reject,
} from "../controllers/offerController.js";

const router = Router();

router.use(
  authenticate,
  authorize("customer")
);

router.patch(
  "/:id/accept",
  validateOfferId,
  accept
);

router.patch(
  "/:id/reject",
  validateOfferId,
  reject
);

export default router;
