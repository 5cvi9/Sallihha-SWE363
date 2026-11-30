import {
    getAdminUsers,
    getAdminUser,
    setUserStatus,
    getAdminCategories,
    addCategory,
    updateCategory,
    removeCategory,
    getAdminReports,
    getAdminReport,
    markReportReviewed,
    resolveReport,
    getAdminFreelancers,
    getAdminFreelancer,
    getAdminDashboard,
} from "../services/adminService.js";

import { getAuditLogs } from "../services/auditService.js";

export async function listUsers(req, res, next) {
    try {
        const users = await getAdminUsers();

        return res.status(200).json({
            success: true,
            data: { users },
        });
    } catch (error) {
        next(error);
    }
}

export async function getUserDetails(req, res, next) {
    try {
        const user = await getAdminUser(req.params.id);

        return res.status(200).json({
            success: true,
            data: { user },
        });
    } catch (error) {
        next(error);
    }
}

export async function changeUserStatus(req, res, next) {
    try {
        const user = await setUserStatus(
            req.user._id,
            req.params.id,
            req.validatedBody.status
        );

        return res.status(200).json({
            success: true,
            message: "Account status updated successfully.",
            data: { user },
        });
    } catch (error) {
        next(error);
    }
}

export async function listCategories(req, res, next) {
    try {
        const categories = await getAdminCategories();

        return res.status(200).json({
            success: true,
            data: { categories },
        });
    } catch (error) {
        next(error);
    }
}

export async function createCategory(req, res, next) {
    try {
        const category = await addCategory(
            req.user._id,
            req.validatedBody.name
        );

        return res.status(201).json({
            success: true,
            message: "Category created successfully.",
            data: { category },
        });
    } catch (error) {
        next(error);
    }
}

export async function editCategory(req, res, next) {
    try {
        const category = await updateCategory(
            req.user._id,
            req.params.id,
            req.validatedBody
        );

        return res.status(200).json({
            success: true,
            message: "Category updated successfully.",
            data: { category },
        });
    } catch (error) {
        next(error);
    }
}

export async function deleteCategory(req, res, next) {
    try {
        const result = await removeCategory(
            req.user._id,
            req.params.id
        );

        return res.status(200).json({
            success: true,
            message: "Category removed successfully.",
            data: result,
        });
    } catch (error) {
        next(error);
    }
}

export async function listAuditLogs(req, res, next) {
    try {
        const logs = await getAuditLogs();

        return res.status(200).json({
            success: true,
            data: { logs },
        });
    } catch (error) {
        next(error);
    }
}

export async function listReports(req, res, next) {
    try {
        const reports = await getAdminReports(
            req.query.status ?? "unresolved"
        );

        return res.status(200).json({
            success: true,
            data: { reports },
        });
    } catch (error) {
        next(error);
    }
}

export async function getReportDetails(req, res, next) {
    try {
        const report = await getAdminReport(req.params.id);

        return res.status(200).json({
            success: true,
            data: { report },
        });
    } catch (error) {
        next(error);
    }
}

export async function reviewReport(req, res, next) {
    try {
        const report = await markReportReviewed(
            req.user._id,
            req.params.id
        );

        return res.status(200).json({
            success: true,
            message: "Report marked as reviewed.",
            data: { report },
        });
    } catch (error) {
        next(error);
    }
}

export async function moderateReport(req, res, next) {
    try {
        const report = await resolveReport(
            req.user._id,
            req.params.id,
            req.validatedBody
        );

        return res.status(200).json({
            success: true,
            message: "Report resolved successfully.",
            data: { report },
        });
    } catch (error) {
        next(error);
    }
}

export async function listFreelancers(req, res, next) {
    try {
        const freelancers = await getAdminFreelancers();

        return res.status(200).json({
            success: true,
            data: { freelancers },
        });
    } catch (error) {
        next(error);
    }
}

export async function getFreelancerDetails(req, res, next) {
    try {
        const freelancer = await getAdminFreelancer(
            req.params.id
        );

        return res.status(200).json({
            success: true,
            data: { freelancer },
        });
    } catch (error) {
        next(error);
    }
}

export async function getDashboard(req, res, next) {
    try {
        const result = await getAdminDashboard();

        return res.status(200).json({
            success: true,
            data: result,
        });
    } catch (error) {
        next(error);
    }
}
