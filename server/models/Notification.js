import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    type: {
      type: String,
      enum: [
        "NEW_OFFER",
        "OFFER_ACCEPTED",
        "OFFER_REJECTED",
        "PROGRESS_UPDATED",
        "REPAIR_COMPLETED",
        "REPAIR_UNREPAIRABLE",
        "OUTCOME_RECORDED",
        "REPORT_RESOLVED",
        "ACCOUNT_STATUS_CHANGED",
      ],
      required: true,
    },

    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },

    requestId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "RepairRequest",
      default: null,
    },

    read: {
      type: Boolean,
      default: false,
    },

    readAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

notificationSchema.index({
  userId: 1,
  read: 1,
  createdAt: -1,
});

const Notification = mongoose.model(
  "Notification",
  notificationSchema
);

export default Notification;
