import multer from "multer";
import { fileTypeFromBuffer } from "file-type";

import AppError from "../utils/AppError.js";
import { UPLOAD_CONFIG } from "../config/upload.js";

const upload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: UPLOAD_CONFIG.MAX_PHOTO_BYTES,
    files: UPLOAD_CONFIG.MAX_PHOTOS,
    fields: 4,
    fieldSize: 10 * 1024,
    parts: 8,
  },

  fileFilter(req, file, callback) {
    if (
      !UPLOAD_CONFIG.ALLOWED_PHOTO_TYPES.includes(
        file.mimetype
      )
    ) {
      return callback(
        new AppError(
          "Only JPG, PNG or WEBP images are allowed.",
          400,
          "INVALID_PHOTO_TYPE"
        )
      );
    }

    callback(null, true);
  },
});

export function uploadPhotos(req, res, next) {
  upload.array("photos", UPLOAD_CONFIG.MAX_PHOTOS)(
    req,
    res,
    (error) => {
      if (error instanceof multer.MulterError) {
        if (error.code === "LIMIT_FILE_SIZE") {
          return next(
            new AppError(
              "Each photo must be 5 MB or smaller.",
              413,
              "PHOTO_TOO_LARGE"
            )
          );
        }

        if (
          error.code === "LIMIT_FILE_COUNT" ||
          error.code === "LIMIT_UNEXPECTED_FILE"
        ) {
          return next(
            new AppError(
              "Upload a maximum of 4 photos using the photos field.",
              400,
              "INVALID_PHOTO_UPLOAD"
            )
          );
        }

        return next(
          new AppError(
            "Invalid upload request.",
            400,
            "UPLOAD_ERROR"
          )
        );
      }

      if (error) {
        return next(error);
      }

      next();
    }
  );
}

export async function validatePhotoContent(req, res, next) {
  try {
    const files = req.files || [];

    if (
      files.length < 1 ||
      files.length > UPLOAD_CONFIG.MAX_PHOTOS
    ) {
      throw new AppError(
        "Upload between 1 and 4 photos.",
        400,
        "INVALID_PHOTO_COUNT"
      );
    }

    for (const file of files) {
      let detectedType;

      try {
        detectedType = await fileTypeFromBuffer(
          file.buffer
        );
      } catch {
        detectedType = undefined;
      }

      if (
        !detectedType ||
        !UPLOAD_CONFIG.ALLOWED_PHOTO_TYPES.includes(
          detectedType.mime
        ) ||
        detectedType.mime !== file.mimetype
      ) {
        throw new AppError(
          "The uploaded file is not a supported image.",
          400,
          "INVALID_PHOTO_CONTENT"
        );
      }

      file.detectedExtension = detectedType.ext;
    }

    next();
  } catch (error) {
    next(error);
  }
}
