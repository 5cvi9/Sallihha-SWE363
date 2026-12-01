import { mkdir, writeFile, unlink } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import path from "node:path";

import { UPLOAD_CONFIG } from "../config/upload.js";

const ALLOWED_EXTENSIONS = new Set([
  "jpg",
  "png",
  "webp",
]);

const SAFE_FILENAME =
  /^[a-f0-9-]{36}\.(jpg|png|webp)$/;

export async function ensureUploadDirectory() {
  await mkdir(UPLOAD_CONFIG.UPLOAD_DIRECTORY, {
    recursive: true,
    mode: 0o700,
  });
}

export function resolvePhotoPath(filename) {
  if (
    typeof filename !== "string" ||
    !SAFE_FILENAME.test(filename)
  ) {
    throw new Error("Invalid photo filename.");
  }

  return path.join(
    UPLOAD_CONFIG.UPLOAD_DIRECTORY,
    filename
  );
}

export async function deletePhotos(filenames = []) {
  const results = await Promise.allSettled(
    filenames.map(async (filename) => {
      try {
        await unlink(resolvePhotoPath(filename));
      } catch (error) {
        if (error.code !== "ENOENT") {
          throw error;
        }
      }
    })
  );

  for (const result of results) {
    if (result.status === "rejected") {
      console.error("Photo cleanup failed.");
    }
  }
}

export async function savePhotos(files) {
  await ensureUploadDirectory();

  const savedFiles = [];

  try {
    for (const file of files) {
      if (
        !ALLOWED_EXTENSIONS.has(
          file.detectedExtension
        ) ||
        !Buffer.isBuffer(file.buffer)
      ) {
        throw new Error("Invalid validated photo.");
      }

      const filename =
        `${randomUUID()}.${file.detectedExtension}`;

      const destination = resolvePhotoPath(filename);

      await writeFile(destination, file.buffer, {
        flag: "wx",
        mode: 0o600,
      });

      savedFiles.push(filename);
    }

    return savedFiles;
  } catch (error) {
    await deletePhotos(savedFiles);
    throw error;
  }
}
