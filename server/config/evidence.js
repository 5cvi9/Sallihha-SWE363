import { fileURLToPath } from "node:url";

export const EVIDENCE_CONFIG = Object.freeze({
  MAX_FILES: 1,

  MAX_FILE_BYTES: 5 * 1024 * 1024,

  ALLOWED_TYPES: Object.freeze([
    "image/jpeg",
    "image/png",
    "image/webp",
    "application/pdf",
  ]),

  UPLOAD_DIRECTORY: fileURLToPath(
    new URL("../uploads/evidence/", import.meta.url)
  ),
});
