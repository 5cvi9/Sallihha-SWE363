import {
    mkdir,
    writeFile,
    unlink,
  } from "node:fs/promises";

  import { randomUUID } from "node:crypto";
  import path from "node:path";

  import { EVIDENCE_CONFIG } from "../config/evidence.js";

  const ALLOWED_EXTENSIONS = new Set([
    "jpg",
    "png",
    "webp",
    "pdf",
  ]);

  const SAFE_FILENAME =
    /^[a-f0-9-]{36}\.(jpg|png|webp|pdf)$/;

  export function resolveEvidencePath(filename) {
    if (
      typeof filename !== "string" ||
      !SAFE_FILENAME.test(filename)
    ) {
      throw new Error("Invalid evidence filename.");
    }

    return path.join(
      EVIDENCE_CONFIG.UPLOAD_DIRECTORY,
      filename
    );
  }

  export async function saveEvidence(file) {
    if (!file) {
      return [];
    }

    if (
      !ALLOWED_EXTENSIONS.has(file.detectedExtension) ||
      !Buffer.isBuffer(file.buffer)
    ) {
      throw new Error("Invalid validated evidence.");
    }

    await mkdir(EVIDENCE_CONFIG.UPLOAD_DIRECTORY, {
      recursive: true,
      mode: 0o700,
    });

    const filename =
      `${randomUUID()}.${file.detectedExtension}`;

    await writeFile(
      resolveEvidencePath(filename),
      file.buffer,
      {
        flag: "wx",
        mode: 0o600,
      }
    );

    return [filename];
  }

  export async function deleteEvidence(filenames = []) {
    for (const filename of filenames) {
      try {
        await unlink(resolveEvidencePath(filename));
      } catch (error) {
        if (error.code !== "ENOENT") {
          console.error("Evidence cleanup failed.");
        }
      }
    }
  }
