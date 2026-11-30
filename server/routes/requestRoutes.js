import { Router } from "express";

import authenticate from "../middleware/authenticate.js";
import authorize from "../middleware/authorize.js";

import {
    uploadPhotos,
    validatePhotoContent,
} from "../middleware/uploadPhotos.js";

import {
    validateCreateRequest,
    validateRequestId,
} from "../validators/requestValidator.js";

import {
    createRequest,
    listRequests,
    getRequest,
    getPhoto,
} from "../controllers/requestController.js";

import {
    listRequestOffers,
} from "../controllers/offerController.js";

import {
    chooseOutcome,
} from "../controllers/repairController.js";

import {
    validateCustomerOutcome,
} from "../validators/repairValidator.js";

import {
    submitReview,
    getReview,
} from "../controllers/reviewController.js";

import {
    validateReview,
} from "../validators/reviewValidator.js";

const router = Router();

router.post(
    "/",
    authenticate,
    authorize("customer"),
    uploadPhotos,
    validateCreateRequest,
    validatePhotoContent,
    createRequest
);

router.get(
    "/",
    authenticate,
    authorize("customer"),
    listRequests
);

router.get(
    "/:id/photos/:filename",
    authenticate,
    authorize("customer", "freelancer", "admin"),
    validateRequestId,
    getPhoto
);

router.get(
    "/:id",
    authenticate,
    authorize("customer"),
    validateRequestId,
    getRequest
);

router.get(
    "/:id/offers",
    authenticate,
    authorize("customer"),
    validateRequestId,
    listRequestOffers
);

router.patch(
    "/:id/outcome",
    authenticate,
    authorize("customer"),
    validateRequestId,
    validateCustomerOutcome,
    chooseOutcome
);

router.post(
    "/:id/review",
    authenticate,
    authorize("customer"),
    validateRequestId,
    validateReview,
    submitReview
);

router.get(
    "/:id/review",
    authenticate,
    authorize("customer"),
    validateRequestId,
    getReview
);

export default router;
