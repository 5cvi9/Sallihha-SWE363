import {
  createReport,
  getUserReports,
  getReportEvidence,
} from "../services/reportService.js";

import { pipeline } from "node:stream/promises";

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
    const evidence = await getReportEvidence(
      req.user,
      req.params.id,
      req.params.filename
    );

    res.set("Cache-Control", "private, no-store");
    res.set("X-Content-Type-Options", "nosniff");
    res.set("Content-Type", evidence.contentType);
    res.set("Content-Length", String(evidence.length));

    res.set(
      "Content-Disposition",
      `attachment; filename="${evidence.filename}"`
    );

    await pipeline(evidence.stream, res);
  } catch (error) {
    next(error);
  }
}
