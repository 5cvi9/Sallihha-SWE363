import Report from "../models/Report.js";
import User from "../models/User.js";
import RepairRequest from "../models/RepairRequest.js";
import Offer from "../models/Offer.js";

import AppError from "../utils/AppError.js";


import {
    saveEvidence,
    deleteEvidence,
    getStoredEvidence,
} from "../utils/evidenceStorage.js";


export function sanitizeReport(report) {
    return {
        id: report._id.toString(),
        reporterId: report.reporterId.toString(),
        targetType: report.targetType,
        targetId: report.targetId.toString(),
        reason: report.reason,
        description: report.description,

        evidence: (report.evidence || []).map(
            (filename) =>
                `/api/reports/${report._id}/evidence/${filename}`
        ),

        status: report.status,
        moderationAction: report.moderationAction ?? null,
        decision: report.decision,
        decisionNote: report.decisionNote,
        decidedBy: report.decidedBy?.toString() ?? null,
        decidedAt: report.decidedAt ?? null,
        createdAt: report.createdAt,
        updatedAt: report.updatedAt,
    };
}

async function verifyReportTarget(user, input) {
    const userId = user._id.toString();

    if (input.targetType === "user") {
        const target = await User.findOne({
            _id: input.targetId,
            role: { $in: ["customer", "freelancer"] },
        }).lean();

        if (!target || target._id.toString() === userId) {
            throw new AppError(
                "Invalid report target.",
                400,
                "INVALID_REPORT_TARGET"
            );
        }

        return;
    }

    if (input.targetType === "request") {
        const request = await RepairRequest.findById(
            input.targetId
        ).lean();

        const canReport =
            request &&
            user.role === "freelancer" &&
            (
                request.assignedFreelancerId?.toString() === userId ||
                (
                    request.status === "Awaiting Offers" &&
                    !request.removed &&
                    (user.categoryIds || []).some(
                        (id) =>
                            id.toString() === request.categoryId.toString()
                    )
                )
            );

        if (!canReport) {
            throw new AppError(
                "Report target not found.",
                404,
                "REPORT_TARGET_NOT_FOUND"
            );
        }

        return;
    }

    if (input.targetType === "offer") {
        const offer = await Offer.findById(
            input.targetId
        ).lean();

        const request = offer
            ? await RepairRequest.findOne({
                _id: offer.requestId,
                customerId: user._id,
            }).lean()
            : null;

        if (
            user.role !== "customer" ||
            !offer ||
            !request ||
            offer.status === "Withdrawn"
        ) {
            throw new AppError(
                "Report target not found.",
                404,
                "REPORT_TARGET_NOT_FOUND"
            );
        }
    }
}

export async function createReport(user, input, file) {
    await verifyReportTarget(user, input);

    const evidence = await saveEvidence(file);

    let report;

    try {
        report = await Report.create({
            reporterId: user._id,
            targetType: input.targetType,
            targetId: input.targetId,
            reason: input.reason,
            description: input.description,
            evidence,
            status: "Open",
        });
    } catch (error) {
        await deleteEvidence(evidence);
        throw error;
    }

    return sanitizeReport(report);
}

export async function getUserReports(userId) {
    const reports = await Report.find({
        reporterId: userId,
    })
        .sort({ createdAt: -1 })
        .lean();

    return reports.map(sanitizeReport);
}


export async function getReportEvidence(
    user,
    reportId,
    filename
) {
    if (
        typeof filename !== "string" ||
        !/^[a-f0-9-]{36}\.(jpg|png|webp|pdf)$/.test(filename)
    ) {
        throw new AppError(
            "Evidence not found.",
            404,
            "EVIDENCE_NOT_FOUND"
        );
    }

    const report = await Report.findById(reportId).lean();

    if (!report || !report.evidence.includes(filename)) {
        throw new AppError(
            "Evidence not found.",
            404,
            "EVIDENCE_NOT_FOUND"
        );
    }

    const isOwner =
        report.reporterId.toString() === user._id.toString();

    const isAdmin = user.role === "admin";

    if (!isOwner && !isAdmin) {
        throw new AppError(
            "Evidence not found.",
            404,
            "EVIDENCE_NOT_FOUND"
        );
    }

    const evidence = await getStoredEvidence(filename);

    if (!evidence) {
        throw new AppError(
            "Evidence not found.",
            404,
            "EVIDENCE_NOT_FOUND"
        );
    }

    return evidence;
}
