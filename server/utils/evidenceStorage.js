
import { randomUUID } from "node:crypto";

import {
    saveFile,
    findFile,
    deleteFile,
    openFileStream,
} from "./gridfsStorage.js";

const BUCKET_NAME = "reportEvidence";

const CONTENT_TYPES = {
    jpg: "image/jpeg",
    png: "image/png",
    webp: "image/webp",
    pdf: "application/pdf",
};

const SAFE_FILENAME =
    /^[a-f0-9-]{36}\.(jpg|png|webp|pdf)$/;

export async function saveEvidence(file) {
    if (!file) return [];

    const contentType =
        CONTENT_TYPES[file.detectedExtension];

    if (
        !Object.hasOwn(
            CONTENT_TYPES,
            file.detectedExtension
        ) ||
        !Buffer.isBuffer(file.buffer)
    ) {
        throw new Error("Invalid validated evidence.");
    }

    const filename =
        `${randomUUID()}.${file.detectedExtension}`;

    await saveFile(
        BUCKET_NAME,
        filename,
        file.buffer,
        contentType
    );

    return [filename];
}

export async function deleteEvidence(filenames = []) {
    for (const filename of filenames) {
        try {
            if (!SAFE_FILENAME.test(filename)) {
                throw new Error("Invalid evidence filename.");
            }

            await deleteFile(BUCKET_NAME, filename);
        } catch {
            console.error("Evidence cleanup failed.");
        }
    }
}

export async function getStoredEvidence(filename) {
    if (
        typeof filename !== "string" ||
        !SAFE_FILENAME.test(filename)
    ) {
        return null;
    }

    const file = await findFile(BUCKET_NAME, filename);

    if (!file) return null;

    return {
        filename,
        contentType:
            CONTENT_TYPES[filename.split(".").pop()],
        length: file.length,
        stream: openFileStream(BUCKET_NAME, file._id),
    };
}
