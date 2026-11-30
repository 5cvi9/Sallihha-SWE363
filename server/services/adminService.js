import User from "../models/User.js";
import Category from "../models/Category.js";
import RepairRequest from "../models/RepairRequest.js";
import Review from "../models/Review.js";
import Session from "../models/Session.js";

import AppError from "../utils/AppError.js";

import { sanitizeUser } from "./authService.js";
import { createAuditLog } from "./auditService.js";

import Report from "../models/Report.js";
import Offer from "../models/Offer.js";

import { sanitizeReport } from "./reportService.js";
import {
    createNotification,
    notifySafely,
} from "./notificationService.js";
import { sanitizeRequest } from "./requestService.js";

const MANAGED_ROLES = ["customer", "freelancer"];

// --------------------
// User Management
// --------------------

export async function getAdminUsers() {
    const users = await User.find({
        role: { $in: MANAGED_ROLES },
    })
        .sort({ joinedAt: -1 })
        .lean();

    return users.map(sanitizeUser);
}

export async function getAdminUser(userId) {
    const user = await User.findOne({
        _id: userId,
        role: { $in: MANAGED_ROLES },
    }).lean();

    if (!user) {
        throw new AppError(
            "User not found.",
            404,
            "USER_NOT_FOUND"
        );
    }

    const requestCount = await RepairRequest.countDocuments({
        $or: [
            { customerId: userId },
            { assignedFreelancerId: userId },
        ],
    });

    const reviews =
        user.role === "freelancer"
            ? await Review.find({ freelancerId: userId })
                .sort({ createdAt: -1 })
                .lean()
            : [];

    const ratingCount = reviews.length;

    const averageRating = ratingCount
        ? Math.round(
            (reviews.reduce(
                (sum, review) => sum + review.rating,
                0
            ) / ratingCount) * 10
        ) / 10
        : 0;

    return {
        ...sanitizeUser(user),
        requestCount,
        averageRating,
        ratingCount,

        reviews: reviews.map((review) => ({
            id: review._id.toString(),
            rating: review.rating,
            text: review.text,
            createdAt: review.createdAt,
        })),
    };
}


export async function setUserStatus(
    adminId,
    userId,
    status
) {
    const user = await User.findOne({
        _id: userId,
        role: { $in: MANAGED_ROLES },
    });

    if (!user) {
        throw new AppError(
            "User not found.",
            404,
            "USER_NOT_FOUND"
        );
    }

    if (user.status === "Pending Activation") {
        throw new AppError(
            "Pending accounts must complete activation first.",
            409,
            "ACCOUNT_PENDING_ACTIVATION"
        );
    }

    if (user.status === status) {
        throw new AppError(
            `Account is already ${status.toLowerCase()}.`,
            409,
            "ACCOUNT_STATUS_UNCHANGED"
        );
    }

    const updated = await User.findOneAndUpdate(
        {
            _id: userId,
            role: { $in: MANAGED_ROLES },
            status: user.status,
        },
        {
            $set: { status },
        },
        {
            returnDocument: "after",
            runValidators: true,
        }
    );

    if (!updated) {
        throw new AppError(
            "Account status has changed. Refresh and try again.",
            409,
            "ACCOUNT_STATE_CHANGED"
        );
    }

    // Revoke existing sessions when suspending an account.
    if (status === "Suspended") {
        await Session.deleteMany({ userId });
    }

    // Record the administrative action.
    await createAuditLog({
        actorId: adminId,
        action:
            status === "Suspended"
                ? `Suspended ${updated.name}`
                : `Reactivated ${updated.name}`,
        targetType: "user",
        targetId: userId,
    });

    // Notify the affected user.
    await notifySafely({
        userId: updated._id,
        type: "ACCOUNT_STATUS_CHANGED",
        message:
            status === "Suspended"
                ? "Your account has been suspended by an administrator."
                : "Your account has been reactivated by an administrator.",
    });

    return sanitizeUser(updated);
}

// --------------------
// Category Management
// --------------------

async function categoryUsage(categoryId) {
    const [
        activeRequests,
        anyRequests,
        providers,
    ] = await Promise.all([
        RepairRequest.countDocuments({
            categoryId,
            status: { $ne: "Closed" },
        }),

        RepairRequest.countDocuments({
            categoryId,
        }),

        User.countDocuments({
            role: "freelancer",
            categoryIds: categoryId,
        }),
    ]);

    return {
        activeRequests,
        anyRequests,
        providers,
    };
}

function sanitizeCategory(category) {
    return {
        id: category._id.toString(),
        name: category.name,
        active: category.active,
        createdAt: category.createdAt,
        updatedAt: category.updatedAt,
    };
}

export async function getAdminCategories() {
    const categories = await Category.find({})
        .sort({ name: 1 })
        .lean();

    return Promise.all(
        categories.map(async (category) => ({
            ...sanitizeCategory(category),
            usage: await categoryUsage(category._id),
        }))
    );
}

export async function addCategory(adminId, name) {
    let category;

    try {
        category = await Category.create({
            name,
            active: true,
        });
    } catch (error) {
        if (error.code === 11000) {
            throw new AppError(
                "A category with this name already exists.",
                409,
                "CATEGORY_ALREADY_EXISTS",
                {
                    name: "Category name is already in use.",
                }
            );
        }

        throw error;
    }

    await createAuditLog({
        actorId: adminId,
        action: `Added category ${category.name}`,
        targetType: "category",
        targetId: category._id,
    });

    return sanitizeCategory(category);
}

export async function updateCategory(
    adminId,
    categoryId,
    updates
) {
    let category;

    try {
        category = await Category.findByIdAndUpdate(
            categoryId,
            { $set: updates },
            {
                returnDocument: "after",
                runValidators: true,
            }
        );
    } catch (error) {
        if (error.code === 11000) {
            throw new AppError(
                "A category with this name already exists.",
                409,
                "CATEGORY_ALREADY_EXISTS"
            );
        }

        throw error;
    }

    if (!category) {
        throw new AppError(
            "Category not found.",
            404,
            "CATEGORY_NOT_FOUND"
        );
    }

    await createAuditLog({
        actorId: adminId,
        action: `Updated category ${category.name}: ${JSON.stringify(updates)}`,
        targetType: "category",
        targetId: categoryId,
    });

    return sanitizeCategory(category);
}

export async function removeCategory(
    adminId,
    categoryId
) {
    const category = await Category.findById(categoryId);

    if (!category) {
        throw new AppError(
            "Category not found.",
            404,
            "CATEGORY_NOT_FOUND"
        );
    }

    const usage = await categoryUsage(categoryId);

    if (usage.anyRequests > 0) {
        throw new AppError(
            "This category is used by repair requests. Deactivate it instead.",
            409,
            "CATEGORY_IN_USE"
        );
    }

    const lastSpecialization = await User.exists({
        role: "freelancer",
        categoryIds: {
            $all: [categoryId],
            $size: 1,
        },
    });

    if (lastSpecialization) {
        throw new AppError(
            "This category is a freelancer's only specialization. Deactivate it instead.",
            409,
            "CATEGORY_REQUIRED_BY_FREELANCER"
        );
    }

    await User.updateMany(
        { categoryIds: categoryId },
        {
            $pull: { categoryIds: categoryId },
        }
    );

    await Category.deleteOne({
        _id: categoryId,
    });

    await createAuditLog({
        actorId: adminId,
        action: `Removed category ${category.name}`,
        targetType: "category",
        targetId: categoryId,
    });

    return {
        id: categoryId.toString(),
        removed: true,
    };
}

export async function getAdminReports(status = "all") {
    const filter = {};

    if (status === "unresolved") {
        filter.status = { $ne: "Resolved" };
    } else if (["Open", "Reviewed", "Resolved"].includes(status)) {
        filter.status = status;
    } else if (status !== "all") {
        throw new AppError(
            "Invalid report status filter.",
            400,
            "INVALID_STATUS"
        );
    }

    const reports = await Report.find(filter)
        .sort({ createdAt: -1 })
        .lean();

    return reports.map(sanitizeReport);
}

export async function getAdminReport(reportId) {
    const report = await Report.findById(reportId).lean();

    if (!report) {
        throw new AppError(
            "Report not found.",
            404,
            "REPORT_NOT_FOUND"
        );
    }

    return sanitizeReport(report);
}

export async function markReportReviewed(adminId, reportId) {
    const report = await Report.findOneAndUpdate(
        {
            _id: reportId,
            status: "Open",
        },
        {
            $set: { status: "Reviewed" },
        },
        {
            returnDocument: "after",
            runValidators: true,
        }
    );

    if (!report) {
        const exists = await Report.exists({ _id: reportId });

        if (!exists) {
            throw new AppError(
                "Report not found.",
                404,
                "REPORT_NOT_FOUND"
            );
        }

        throw new AppError(
            "This report has already been reviewed.",
            409,
            "REPORT_ALREADY_REVIEWED"
        );
    }

    await createAuditLog({
        actorId: adminId,
        action: "Marked report as reviewed",
        targetType: "report",
        targetId: reportId,
    });

    return sanitizeReport(report);
}

async function reportedAccountId(report) {
    if (report.targetType === "user") {
        return report.targetId;
    }

    if (report.targetType === "request") {
        const request = await RepairRequest.findById(
            report.targetId
        ).lean();

        return request?.customerId;
    }

    if (report.targetType === "offer") {
        const offer = await Offer.findById(
            report.targetId
        ).lean();

        return offer?.freelancerId;
    }

    return null;
}

export async function resolveReport(
    adminId,
    reportId,
    input
) {
    const report = await Report.findById(reportId);

    if (!report) {
        throw new AppError(
            "Report not found.",
            404,
            "REPORT_NOT_FOUND"
        );
    }

    if (report.status === "Resolved") {
        throw new AppError(
            "This report is already resolved.",
            409,
            "REPORT_ALREADY_RESOLVED"
        );
    }

    const { action, note } = input;

    let decision = "Dismissed — no violation found";

    if (action === "remove-content") {
        if (report.targetType === "request") {
            const request = await RepairRequest.findByIdAndUpdate(
                report.targetId,
                { $set: { removed: true } },
                { returnDocument: "after" }
            );

            if (!request) {
                throw new AppError(
                    "Reported request not found.",
                    404,
                    "REPORT_TARGET_NOT_FOUND"
                );
            }

            await Offer.updateMany(
                {
                    requestId: report.targetId,
                    status: "Pending",
                },
                {
                    $set: { status: "Withdrawn" },
                }
            );

            decision = "Request listing removed";

        } else if (report.targetType === "offer") {
            const offer = await Offer.findOneAndUpdate(
                {
                    _id: report.targetId,
                    status: "Pending",
                },
                {
                    $set: { status: "Withdrawn" },
                },
                {
                    returnDocument: "after",
                }
            );

            if (!offer) {
                throw new AppError(
                    "Only pending offers can be withdrawn.",
                    409,
                    "OFFER_NOT_PENDING"
                );
            }

            decision = "Offer withdrawn by moderator";

        } else {
            throw new AppError(
                "User profiles cannot be removed. Suspend the account instead.",
                400,
                "INVALID_MODERATION_ACTION"
            );
        }

        await createAuditLog({
            actorId: adminId,
            action: decision,
            targetType: report.targetType,
            targetId: report.targetId,
        });
    }

    if (action === "suspend-account") {
        const userId = await reportedAccountId(report);

        const user = userId
            ? await User.findOne({
                _id: userId,
                role: { $in: MANAGED_ROLES },
            })
            : null;

        if (!user) {
            throw new AppError(
                "Reported account not found.",
                404,
                "USER_NOT_FOUND"
            );
        }

        if (user.status !== "Suspended") {
            await setUserStatus(
                adminId,
                user._id,
                "Suspended"
            );
        }

        decision = `Account suspended: ${user.name}`;
    }

    const updated = await Report.findOneAndUpdate(
        {
            _id: reportId,
            status: { $in: ["Open", "Reviewed"] },
        },
        {
            $set: {
                status: "Resolved",
                moderationAction: action,
                decision,
                decisionNote: note,
                decidedBy: adminId,
                decidedAt: new Date(),
            },
        },
        {
            returnDocument: "after",
            runValidators: true,
        }
    );

    if (!updated) {
        throw new AppError(
            "This report is already resolved.",
            409,
            "REPORT_ALREADY_RESOLVED"
        );
    }

    await createAuditLog({
        actorId: adminId,
        action: `Resolved report: ${decision}`,
        targetType: "report",
        targetId: reportId,
    });

    try {
        await createNotification({
            userId: report.reporterId,
            type: "REPORT_RESOLVED",
            message: `Your report has been resolved. ${decision}`,
        });
    } catch (error) {
        console.error(
            "Report notification failed:",
            error.name
        );
    }

    return sanitizeReport(updated);
}

export async function getAdminFreelancers() {
    const freelancers = await User.find({
        role: "freelancer",
    })
        .sort({ joinedAt: -1 })
        .lean();

    return Promise.all(
        freelancers.map(async (freelancer) => {
            const details = await getAdminUser(freelancer._id);

            const unresolvedReports = await Report.countDocuments({
                targetType: "user",
                targetId: freelancer._id,
                status: { $ne: "Resolved" },
            });

            return {
                ...details,
                unresolvedReports,
            };
        })
    );
}

export async function getAdminFreelancer(freelancerId) {
    const user = await User.exists({
        _id: freelancerId,
        role: "freelancer",
    });

    if (!user) {
        throw new AppError(
            "Freelancer not found.",
            404,
            "FREELANCER_NOT_FOUND"
        );
    }

    return getAdminUser(freelancerId);
}

export async function getAdminDashboard() {
    const [requests, categories] = await Promise.all([
        RepairRequest.find({})
            .sort({ createdAt: -1 })
            .lean(),

        Category.find({})
            .sort({ name: 1 })
            .lean(),
    ]);

    const statuses = [
        "Awaiting Offers",
        "In Progress",
        "Awaiting Customer Decision",
        "Closed",
    ];

    const outcomes = [
        "Completed",
        "Returned to Customer",
        "Donated",
        "Reused for Parts",
        "Recycled",
    ];

    return {
        totalRequests: requests.length,

        byStatus: Object.fromEntries(
            statuses.map((status) => [
                status,
                requests.filter(
                    (request) => request.status === status
                ).length,
            ])
        ),

        byOutcome: Object.fromEntries(
            outcomes.map((outcome) => [
                outcome,
                requests.filter(
                    (request) => request.outcome === outcome
                ).length,
            ])
        ),

        byCategory: categories.map((category) => ({
            categoryId: category._id.toString(),
            name: category.name,
            count: requests.filter(
                (request) =>
                    String(request.categoryId) ===
                    String(category._id)
            ).length,
        })),

        requests: requests.map(sanitizeRequest),
    };
}
