import "dotenv/config";
import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import cookieParser from "cookie-parser";

import authRoutes from "./routes/authRoutes.js";
import csrfProtection from "./middleware/csrfProtection.js";
import notFound from "./middleware/notFound.js";
import errorHandler from "./middleware/errorHandler.js";

import categoryRoutes from "./routes/categoryRoutes.js";
import requestRoutes from "./routes/requestRoutes.js";

import freelancerRoutes from "./routes/freelancerRoutes.js";

import offerRoutes from "./routes/offerRoutes.js";

import reviewRoutes from "./routes/reviewRoutes.js";

import reportRoutes from "./routes/reportRoutes.js";

import notificationRoutes from "./routes/notificationRoutes.js";

import adminRoutes from "./routes/adminRoutes.js";

const app = express();

app.disable("x-powered-by");

if (process.env.TRUST_PROXY_HOPS) {
    const hops = Number(process.env.TRUST_PROXY_HOPS);

    if (!Number.isInteger(hops) || hops < 1) {
        throw new Error("Invalid trust proxy configuration.");
    }

    app.set("trust proxy", hops);
}

// Allow requests from the configured frontend.
app.use(
    cors({
        origin: process.env.CLIENT_ORIGIN,
        credentials: true,
        methods: [
            "GET",
            "POST",
            "PUT",
            "PATCH",
            "DELETE",
            "OPTIONS",
        ],
        allowedHeaders: ["Content-Type"],
    })
);

// Protect state-changing requests.
app.use(csrfProtection);

// Parse request bodies and cookies.
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());

// Health check endpoint.
app.get("/api/health", (req, res) => {
    const databaseConnected =
        mongoose.connection.readyState === 1;

    res.status(databaseConnected ? 200 : 503).json({
        success: databaseConnected,
        message: databaseConnected
            ? "Sallihha API is running"
            : "Database is unavailable",
        database: databaseConnected
            ? "connected"
            : "disconnected",
    });
});

// Authentication routes.
app.use("/api/auth", authRoutes);

app.use("/api/categories", categoryRoutes);

app.use("/api/requests", requestRoutes);

app.use("/api/freelancer", freelancerRoutes);

app.use("/api/offers", offerRoutes);

app.use("/api/freelancers", reviewRoutes);

app.use("/api/reports", reportRoutes);

app.use("/api/notifications", notificationRoutes);

app.use("/api/admin", adminRoutes);

// Handle unknown endpoints.
app.use(notFound);

// Centralized error handling.
app.use(errorHandler);

export default app;
