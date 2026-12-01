import mongoose from "mongoose";

const auditLogSchema = new mongoose.Schema(
  {
    actorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    action: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },

    targetType: {
      type: String,
      enum: [
        "user",
        "category",
        "request",
        "offer",
        "report",
      ],
      required: true,
    },

    targetId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },

    at: {
      type: Date,
      default: Date.now,
      immutable: true,
    },
  },
  {
    timestamps: true,
  }
);

auditLogSchema.index({
  actorId: 1,
  at: -1,
});

auditLogSchema.index({
  targetType: 1,
  targetId: 1,
  at: -1,
});

auditLogSchema.index({
  at: -1,
});

const AuditLog = mongoose.model(
  "AuditLog",
  auditLogSchema
);

export default AuditLog;
