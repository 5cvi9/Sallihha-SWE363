import mongoose from "mongoose";

const activationTokenSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            unique: true,
        },

        tokenHash: {
            type: String,
            required: true,
            unique: true,
            select: false,
        },

        expiresAt: {
            type: Date,
            required: true,
        },

        usedAt: {
            type: Date,
            default: null,
        },
    },
    {
        timestamps: true,
    }
);

activationTokenSchema.index(
    { expiresAt: 1 },
    { expireAfterSeconds: 0 }
);

const ActivationToken = mongoose.model(
    "ActivationToken",
    activationTokenSchema
);

export default ActivationToken;
