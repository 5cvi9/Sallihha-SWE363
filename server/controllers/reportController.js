import {
    createReport,
    getUserReports,
    getReportEvidence,
  } from "../services/reportService.js";

  import AppError from "../utils/AppError.js";

  export async function submitReport(req, res, next) {
    try {
      const report = await createReport(
        req.user,
        req.validatedBody,
        req.file
      );

      return res.status(201).json({
        success: true,
        message: "Report submitted successfully.",
        data: { report },
      });
    } catch (error) {
      next(error);
    }
  }

  export async function listReports(req, res, next) {
    try {
      const reports = await getUserReports(req.user._id);

      return res.status(200).json({
        success: true,
        data: { reports },
      });
    } catch (error) {
      next(error);
    }
  }

  export async function getEvidence(req, res, next) {
    try {
      const evidencePath = await getReportEvidence(
        req.user,
        req.params.id,
        req.params.filename
      );

      res.set("Cache-Control", "private, no-store");
      res.set("X-Content-Type-Options", "nosniff");

      return res.download(evidencePath, (error) => {
        if (!error) return;

        if (res.headersSent) {
          return next(error);
        }

        if (error.code === "ENOENT" || error.status === 404) {
          return next(
            new AppError(
              "Evidence not found.",
              404,
              "EVIDENCE_NOT_FOUND"
            )
          );
        }

        next(error);
      });
    } catch (error) {
      next(error);
    }
  }
