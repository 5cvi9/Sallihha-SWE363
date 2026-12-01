import { fileURLToPath } from "node:url";

export const UPLOAD_CONFIG = Object.freeze({
  MAX_PHOTOS: 4,

  MAX_PHOTO_BYTES: 5 * 1024 * 1024,

  ALLOWED_PHOTO_TYPES: Object.freeze([
    "image/jpeg",
    "image/png",
    "image/webp",
  ]),

  UPLOAD_DIRECTORY: fileURLToPath(
    new URL("../uploads/requests/", import.meta.url)
  ),
});
