import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, "Full name is required."],
            trim: true,
            maxlength: 100,
        },

        email: {
            type: String,
            required: [true, "Email is required."],
            unique: true,
            lowercase: true,
            trim: true,
            match: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/,
        },

        phone: {
            type: String,
            required: [true, "Phone number is required."],
            trim: true,
            match: /^\+?[0-9\s-]{8,15}$/,
        },

        passwordHash: {
            type: String,
            required: true,
            select: false,
        },

        role: {
            type: String,
            enum: ["customer", "freelancer", "admin"],
            required: true,
        },

        status: {
            type: String,
            enum: ["Pending Activation", "Active", "Suspended"],
            default: "Pending Activation",
        },

        categoryIds: {
            type: [
                {
                    type: mongoose.Schema.Types.ObjectId,
                    ref: "Category",
                },
            ],
            default: [],
            validate: {
                validator: function (categories) {
                    return (
                        this.role !== "freelancer" ||
                        categories.length > 0
                    );
                },
                message: "Select at least one repair category.",
            },
        },

        bio: {
            type: String,
            trim: true,
            maxlength: 400,
            default: "",
        },

        city: {
            type: String,
            trim: true,
            maxlength: 100,
            default: "",
        },

        joinedAt: {
            type: Date,
            default: Date.now,
        },
    },
    {
        timestamps: true,
    }
);

userSchema.index({ role: 1, status: 1 });

const User = mongoose.model("User", userSchema);

export default User;
