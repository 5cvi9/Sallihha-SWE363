import mongoose from "mongoose";

const sessionSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },

        tokenHash: {
            type: String,
            required: true,
            unique: true,
            select: false,
        },

        lastActivity: {
            type: Date,
            default: Date.now,
            required: true,
        },

        expiresAt: {
            type: Date,
            required: true,
        },

        absoluteExpiresAt: {
            type: Date,
            required: true,
        },
    },
    {
        timestamps: true,
    }
);

sessionSchema.index(
    { expiresAt: 1 },
    { expireAfterSeconds: 0 }
);

sessionSchema.index({ userId: 1 });

const Session = mongoose.model(
    "Session",
    sessionSchema
);

export default Session;
