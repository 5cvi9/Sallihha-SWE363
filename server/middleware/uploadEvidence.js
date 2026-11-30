import multer from "multer";
import { fileTypeFromBuffer } from "file-type";

import AppError from "../utils/AppError.js";
import { EVIDENCE_CONFIG } from "../config/evidence.js";

const upload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: EVIDENCE_CONFIG.MAX_FILE_BYTES,
    files: EVIDENCE_CONFIG.MAX_FILES,
    fields: 4,
    fieldSize: 10 * 1024,
    parts: 6,
  },

  fileFilter(req, file, callback) {
    if (
      !EVIDENCE_CONFIG.ALLOWED_TYPES.includes(
        file.mimetype
      )
    ) {
      return callback(
        new AppError(
          "Evidence must be JPG, PNG, WEBP or PDF.",
          400,
          "INVALID_EVIDENCE_TYPE"
        )
      );
    }

    callback(null, true);
  },
});

export function uploadEvidence(req, res, next) {
  upload.single("evidence")(req, res, (error) => {
    if (error instanceof multer.MulterError) {
      if (error.code === "LIMIT_FILE_SIZE") {
        return next(
          new AppError(
            "Evidence must be 5 MB or smaller.",
            413,
            "EVIDENCE_TOO_LARGE"
          )
        );
      }

      return next(
        new AppError(
          "Upload a maximum of one evidence file.",
          400,
          "INVALID_EVIDENCE_UPLOAD"
        )
      );
    }

    if (error) {
      return next(error);
    }

    next();
  });
}

export async function validateEvidenceContent(
  req,
  res,
  next
) {
  try {
    // Evidence is optional.
    if (!req.file) {
      return next();
    }

    let detectedType;

    try {
      detectedType = await fileTypeFromBuffer(
        req.file.buffer
      );
    } catch {
      detectedType = undefined;
    }

    if (
      !detectedType ||
      !EVIDENCE_CONFIG.ALLOWED_TYPES.includes(
        detectedType.mime
      ) ||
      detectedType.mime !== req.file.mimetype
    ) {
      throw new AppError(
        "The evidence file is not a supported image or PDF.",
        400,
        "INVALID_EVIDENCE_CONTENT"
      );
    }

    req.file.detectedExtension = detectedType.ext;

    next();
  } catch (error) {
    next(error);
  }
}
