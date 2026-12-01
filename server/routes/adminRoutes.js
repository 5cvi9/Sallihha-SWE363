import { Router } from "express";

import authenticate from "../middleware/authenticate.js";
import authorize from "../middleware/authorize.js";

import {
  validateAdminId,
  validateUserStatus,
  validateCategoryCreate,
  validateCategoryUpdate,
  validateModeration,
} from "../validators/adminValidator.js";

import {
  listUsers,
  getUserDetails,
  changeUserStatus,
  listCategories,
  createCategory,
  editCategory,
  deleteCategory,
  listAuditLogs,
  listReports,
  getReportDetails,
  reviewReport,
  moderateReport,
  listFreelancers,
  getFreelancerDetails,
  getDashboard,
} from "../controllers/adminController.js";

const router = Router();

router.use(authenticate, authorize("admin"));

// User management
router.get("/users", listUsers);

router.get(
  "/users/:id",
  validateAdminId,
  getUserDetails
);

router.patch(
  "/users/:id/status",
  validateAdminId,
  validateUserStatus,
  changeUserStatus
);

// Freelancer profiles
router.get("/freelancers", listFreelancers);

router.get(
  "/freelancers/:id",
  validateAdminId,
  getFreelancerDetails
);

// Category management
router.get("/categories", listCategories);

router.post(
  "/categories",
  validateCategoryCreate,
  createCategory
);

router.patch(
  "/categories/:id",
  validateAdminId,
  validateCategoryUpdate,
  editCategory
);

router.delete(
  "/categories/:id",
  validateAdminId,
  deleteCategory
);

// Report moderation
router.get("/reports", listReports);

router.get(
  "/reports/:id",
  validateAdminId,
  getReportDetails
);

router.patch(
  "/reports/:id/review",
  validateAdminId,
  reviewReport
);

router.patch(
  "/reports/:id/resolve",
  validateAdminId,
  validateModeration,
  moderateReport
);

// Platform activity and audit history
router.get("/dashboard", getDashboard);

router.get("/audit-logs", listAuditLogs);

export default router;
