
import {
    createRepairRequest,
    getCustomerRequests,
    getCustomerRequest,
    getRequestPhoto,
} from "../services/requestService.js";

import { pipeline } from "node:stream/promises";

export async function createRequest(req, res, next) {
    try {
        const request = await createRepairRequest(
            req.user._id,
            req.validatedBody,
            req.files
        );

        return res.status(201).json({
            success: true,
            message: "Repair request posted successfully.",
            data: {
                request,
            },
        });
    } catch (error) {
        next(error);
    }
}

export async function listRequests(req, res, next) {
    try {
        const requests = await getCustomerRequests(
            req.user._id
        );

        return res.status(200).json({
            success: true,
            data: {
                requests,
            },
        });
    } catch (error) {
        next(error);
    }
}

export async function getRequest(req, res, next) {
    try {
        const request = await getCustomerRequest(
            req.user._id,
            req.params.id
        );

        return res.status(200).json({
            success: true,
            data: {
                request,
            },
        });
    } catch (error) {
        next(error);
    }
}

export async function getPhoto(req, res, next) {
    try {
        const photo = await getRequestPhoto(
            req.user,
            req.params.id,
            req.params.filename
        );

        res.set("Cache-Control", "private, no-store");
        res.set("X-Content-Type-Options", "nosniff");
        res.set("Content-Type", photo.contentType);
        res.set("Content-Length", String(photo.length));

        await pipeline(photo.stream, res);
    } catch (error) {
        next(error);
    }
}
