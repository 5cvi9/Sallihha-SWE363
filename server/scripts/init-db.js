import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";

import Category from "../models/Category.js";
import User from "../models/User.js";
import RepairRequest from "../models/RepairRequest.js";
import Offer from "../models/Offer.js";
import Review from "../models/Review.js";
import Report from "../models/Report.js";
import Notification from "../models/Notification.js";
import AuditLog from "../models/AuditLog.js";
import Session from "../models/Session.js";
import ActivationToken from "../models/ActivationToken.js";

const models = [
    Category,
    User,
    RepairRequest,
    Offer,
    Review,
    Report,
    Notification,
    AuditLog,
    Session,
    ActivationToken,
];

async function initializeDatabase() {
    try {
        await connectDB();

        for (const model of models) {
            await model.init();

            const indexes = await model.collection.indexes();

            console.log(
                `${model.modelName}: initialized (${indexes.length} indexes)`
            );
        }

        console.log("Database initialization completed successfully.");
    } catch (error) {
        console.error(
            "Database initialization failed:",
            error.name,
            error.code ?? ""
        );

        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
}

initializeDatabase();
