
import mongoose from "mongoose";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";

function getBucket(bucketName) {
    const db = mongoose.connection.db;

    if (!db) {
        throw new Error("Database is not connected.");
    }

    return new mongoose.mongo.GridFSBucket(db, {
        bucketName,
    });
}

export async function saveFile(
    bucketName,
    filename,
    buffer,
    contentType
) {
    const bucket = getBucket(bucketName);

    const uploadStream = bucket.openUploadStream(
        filename,
        {
            metadata: { contentType },
        }
    );

    await pipeline(
        Readable.from([buffer]),
        uploadStream
    );

    return filename;
}

export async function findFile(bucketName, filename) {
    const bucket = getBucket(bucketName);

    return bucket.find({ filename }).limit(1).next();
}

export function openFileStream(bucketName, fileId) {
    return getBucket(bucketName)
        .openDownloadStream(fileId);
}

export async function deleteFile(bucketName, filename) {
    const bucket = getBucket(bucketName);
    const file = await findFile(bucketName, filename);

    if (file) {
        await bucket.delete(file._id);
    }
}
