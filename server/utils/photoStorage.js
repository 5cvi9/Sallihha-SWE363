
import { randomUUID } from "node:crypto";

import {
    saveFile,
    findFile,
    deleteFile,
    openFileStream,
} from "./gridfsStorage.js";

const BUCKET_NAME = "requestPhotos";

const CONTENT_TYPES = {
    jpg: "image/jpeg",
    png: "image/png",
    webp: "image/webp",
};

const SAFE_FILENAME =
    /^[a-f0-9-]{36}\.(jpg|png|webp)$/;

export async function deletePhotos(filenames = []) {
    const results = await Promise.allSettled(
        filenames.map(async (filename) => {
            if (!SAFE_FILENAME.test(filename)) {
                throw new Error("Invalid photo filename.");
            }

            await deleteFile(BUCKET_NAME, filename);
        })
    );

    for (const result of results) {
        if (result.status === "rejected") {
            console.error("Photo cleanup failed.");
        }
    }
}

export async function savePhotos(files = []) {
    const savedFiles = [];

    try {
        for (const file of files) {
            const contentType =
                CONTENT_TYPES[file.detectedExtension];

            if (
                !Object.hasOwn(
                    CONTENT_TYPES,
                    file.detectedExtension
                ) ||
                !Buffer.isBuffer(file.buffer)
            ) {
                throw new Error("Invalid validated photo.");
            }

            const filename =
                `${randomUUID()}.${file.detectedExtension}`;

            await saveFile(
                BUCKET_NAME,
                filename,
                file.buffer,
                contentType
            );

            savedFiles.push(filename);
        }

        return savedFiles;
    } catch (error) {
        await deletePhotos(savedFiles);
        throw error;
    }
}

export async function getStoredPhoto(filename) {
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
