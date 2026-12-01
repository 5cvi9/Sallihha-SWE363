import mongoose from "mongoose";

const offerSchema = new mongoose.Schema(
  {
    requestId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "RepairRequest",
      required: true,
    },

    freelancerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    price: {
      type: Number,
      required: true,
      min: 0.01,
      max: 100000,
      set: (value) => Math.round(value * 100) / 100,
    },

    note: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },

    status: {
      type: String,
      enum: [
        "Pending",
        "Accepted",
        "Rejected",
        "Not Selected",
        "Withdrawn",
      ],
      default: "Pending",
    },
  },
  {
    timestamps: true,
  }
);

offerSchema.index(
  {
    requestId: 1,
    freelancerId: 1,
  },
  {
    unique: true,
    partialFilterExpression: {
      status: "Pending",
    },
  }
);

offerSchema.index(
  { requestId: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: "Accepted",
    },
  }
);

offerSchema.index({
  freelancerId: 1,
  status: 1,
  createdAt: -1,
});

offerSchema.index({
  requestId: 1,
  createdAt: -1,
});

const Offer = mongoose.model("Offer", offerSchema);

export default Offer;
