import mongoose from "mongoose";

const reportSchema = new mongoose.Schema(
  {
    reporterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    targetType: {
      type: String,
      enum: ["user", "request", "offer"],
      required: true,
    },

    targetId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },

    reason: {
      type: String,
      enum: [
        "Inappropriate behavior",
        "Misleading or fake content",
        "Suspected fraud or scam",
        "Spam",
        "Harassment",
        "Other",
      ],
      required: true,
    },

    description: {
      type: String,
      required: true,
      trim: true,
      minlength: 10,
      maxlength: 1000,
    },

    evidence: {
      type: [String],
      default: [],
      validate: {
        validator: (files) => files.length <= 1,
        message: "Upload a maximum of one evidence files.",
      },
    },

    status: {
      type: String,
      enum: ["Open", "Reviewed", "Resolved"],
      default: "Open",
    },

    moderationAction: {
      type: String,
      enum: [
        "dismiss",
        "remove-content",
        "suspend-account",
      ],
      default: null,
    },

    decision: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },

    decisionNote: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },

    decidedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    decidedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

reportSchema.index({
  status: 1,
  createdAt: -1,
});

reportSchema.index({
  reporterId: 1,
  createdAt: -1,
});

reportSchema.index({
  targetType: 1,
  targetId: 1,
});

const Report = mongoose.model("Report", reportSchema);

export default Report;
