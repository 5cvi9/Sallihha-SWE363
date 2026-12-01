import mongoose from "mongoose";

const historySchema = new mongoose.Schema(
    {
        label: {
            type: String,
            required: true,
            trim: true,
        },

        at: {
            type: Date,
            default: Date.now,
        },

        note: {
            type: String,
            trim: true,
            maxlength: 500,
        },
    },
    { _id: false }
);

const repairRequestSchema = new mongoose.Schema(
    {
        customerId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },

        categoryId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Category",
            required: true,
        },

        title: {
            type: String,
            required: true,
            trim: true,
            maxlength: 80,
        },

        deviceModel: {
            type: String,
            trim: true,
            maxlength: 60,
            default: "",
        },

        description: {
            type: String,
            required: true,
            trim: true,
            minlength: 20,
            maxlength: 1000,
        },

        photos: {
            type: [String],
            required: true,
            validate: {
                validator: (photos) =>
                    photos.length >= 1 && photos.length <= 4,
                message: "Upload between 1 and 4 photos.",
            },
        },

        status: {
            type: String,
            enum: [
                "Awaiting Offers",
                "In Progress",
                "Awaiting Customer Decision",
                "Closed",
            ],
            default: "Awaiting Offers",
        },

        stage: {
            type: String,
            enum: [
                "Diagnosis Confirmed",
                "In Repair",
                "Ready for Pickup",
            ],
            default: null,
        },

        assignedFreelancerId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null,
        },

        acceptedOfferId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Offer",
            default: null,
        },

        outcome: {
            type: String,
            enum: [
                "Completed",
                "Returned to Customer",
                "Donated",
                "Reused for Parts",
                "Recycled",
            ],
            default: null,
        },

        history: {
            type: [historySchema],
            default: [],
        },

        closedAt: {
            type: Date,
            default: null,
        },

        removed: {
            type: Boolean,
            default: false,
        },
    },
    {
        timestamps: true,
    }
);

repairRequestSchema.index({
    customerId: 1,
    createdAt: -1,
});

repairRequestSchema.index({
    categoryId: 1,
    status: 1,
    removed: 1,
    createdAt: -1,
});

repairRequestSchema.index({
    assignedFreelancerId: 1,
    status: 1,
});

const RepairRequest = mongoose.model(
    "RepairRequest",
    repairRequestSchema
);

export default RepairRequest;
