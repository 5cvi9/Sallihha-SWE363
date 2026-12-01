import Offer from "../models/Offer.js";
import RepairRequest from "../models/RepairRequest.js";
import AppError from "../utils/AppError.js";

import { sanitizeRequest } from "./requestService.js";
import { notifySafely } from "./notificationService.js";

export function sanitizeOffer(offer) {
  return {
    id: offer._id.toString(),
    requestId: offer.requestId.toString(),
    freelancerId: offer.freelancerId.toString(),
    price: offer.price,
    note: offer.note,
    status: offer.status,
    createdAt: offer.createdAt,
    updatedAt: offer.updatedAt,
  };
}

// Create a new repair offer.
export async function createOffer(user, requestId, input) {
  const request = await RepairRequest.findOne({
    _id: requestId,
    removed: false,
  });

  if (!request) {
    throw new AppError(
      "Repair request not found.",
      404,
      "REQUEST_NOT_FOUND"
    );
  }

  if (request.status !== "Awaiting Offers") {
    throw new AppError(
      "This request is no longer accepting offers.",
      409,
      "REQUEST_NOT_OPEN"
    );
  }

  const matchingCategory = (user.categoryIds || []).some(
    (id) => id.toString() === request.categoryId.toString()
  );

  if (!matchingCategory) {
    throw new AppError(
      "This request does not match your repair categories.",
      403,
      "CATEGORY_NOT_ALLOWED"
    );
  }

  const existingOffer = await Offer.exists({
    requestId,
    freelancerId: user._id,
    status: "Pending",
  });

  if (existingOffer) {
    throw new AppError(
      "You already have an active offer on this request.",
      409,
      "DUPLICATE_PENDING_OFFER"
    );
  }

  try {
    const offer = await Offer.create({
      requestId,
      freelancerId: user._id,
      price: input.price,
      note: input.note,
      status: "Pending",
    });

    // Notify the customer about the new offer.
    await notifySafely({
      userId: request.customerId,
      type: "NEW_OFFER",
      message: `You received a new offer of SAR ${offer.price} for "${request.title}".`,
      requestId: request._id,
    });

    return sanitizeOffer(offer);
  } catch (error) {
    if (error.code === 11000) {
      throw new AppError(
        "You already have an active offer on this request.",
        409,
        "DUPLICATE_PENDING_OFFER"
      );
    }

    throw error;
  }
}

// Retrieve all offers submitted by a freelancer.
export async function getFreelancerOffers(freelancerId) {
  const offers = await Offer.find({
    freelancerId,
  })
    .sort({ createdAt: -1 })
    .lean();

  return offers.map(sanitizeOffer);
}

// Withdraw a pending offer.
export async function withdrawOffer(freelancerId, offerId) {
  const offer = await Offer.findOneAndUpdate(
    {
      _id: offerId,
      freelancerId,
      status: "Pending",
    },
    {
      $set: { status: "Withdrawn" },
    },
    {
      returnDocument: "after",
      runValidators: true,
    }
  );

  if (!offer) {
    const existing = await Offer.exists({
      _id: offerId,
      freelancerId,
    });

    if (!existing) {
      throw new AppError(
        "Offer not found.",
        404,
        "OFFER_NOT_FOUND"
      );
    }

    throw new AppError(
      "Only pending offers can be withdrawn.",
      409,
      "OFFER_NOT_PENDING"
    );
  }

  return sanitizeOffer(offer);
}

// Retrieve offers belonging to a customer's request.
export async function getCustomerRequestOffers(
  customerId,
  requestId
) {
  const request = await RepairRequest.exists({
    _id: requestId,
    customerId,
  });

  if (!request) {
    throw new AppError(
      "Repair request not found.",
      404,
      "REQUEST_NOT_FOUND"
    );
  }

  const offers = await Offer.find({
    requestId,
    status: { $ne: "Withdrawn" },
  })
    .sort({ createdAt: -1 })
    .lean();

  return offers.map(sanitizeOffer);
}

// Accept an offer and assign the freelancer.
export async function acceptOffer(customerId, offerId) {
  const offer = await Offer.findById(offerId);

  if (!offer) {
    throw new AppError(
      "Offer not found.",
      404,
      "OFFER_NOT_FOUND"
    );
  }

  const request = await RepairRequest.findOne({
    _id: offer.requestId,
    customerId,
    removed: false,
  });

  if (!request) {
    throw new AppError(
      "Repair request not found.",
      404,
      "REQUEST_NOT_FOUND"
    );
  }

  if (
    request.status !== "Awaiting Offers" ||
    request.assignedFreelancerId ||
    request.acceptedOfferId
  ) {
    throw new AppError(
      "This request already has an accepted offer or is unavailable.",
      409,
      "REQUEST_NOT_OPEN"
    );
  }

  if (offer.status !== "Pending") {
    throw new AppError(
      "Only pending offers can be accepted.",
      409,
      "OFFER_NOT_PENDING"
    );
  }

  let acceptedOffer;

  try {
    acceptedOffer = await Offer.findOneAndUpdate(
      {
        _id: offerId,
        status: "Pending",
      },
      {
        $set: { status: "Accepted" },
      },
      {
        returnDocument: "after",
        runValidators: true,
      }
    );
  } catch (error) {
    if (error.code === 11000) {
      throw new AppError(
        "Another offer has already been accepted.",
        409,
        "OFFER_ALREADY_ACCEPTED"
      );
    }

    throw error;
  }

  if (!acceptedOffer) {
    throw new AppError(
      "This offer is no longer pending.",
      409,
      "OFFER_NOT_PENDING"
    );
  }

  const now = new Date();

  let updatedRequest;

  try {
    updatedRequest = await RepairRequest.findOneAndUpdate(
      {
        _id: request._id,
        customerId,
        status: "Awaiting Offers",
        assignedFreelancerId: null,
        acceptedOfferId: null,
        removed: false,
      },
      {
        $set: {
          status: "In Progress",
          assignedFreelancerId: offer.freelancerId,
          acceptedOfferId: offer._id,
          stage: "Diagnosis Confirmed",
        },

        $push: {
          history: {
            $each: [
              {
                label: "Offer accepted",
                at: now,
                note: `SAR ${offer.price}`,
              },
              {
                label: "Diagnosis Confirmed",
                at: now,
              },
            ],
          },
        },
      },
      {
        returnDocument: "after",
        runValidators: true,
      }
    );
  } catch (error) {
    // The write outcome may be uncertain.
    // Do not blindly revert an accepted offer.
    throw error;
  }

  if (!updatedRequest) {
    await Offer.updateOne(
      {
        _id: offerId,
        status: "Accepted",
      },
      {
        $set: { status: "Pending" },
      }
    );

    throw new AppError(
      "This request is no longer available.",
      409,
      "REQUEST_NOT_OPEN"
    );
  }

  // Close competing pending offers.
  await Offer.updateMany(
    {
      requestId: request._id,
      _id: { $ne: offerId },
      status: "Pending",
    },
    {
      $set: { status: "Not Selected" },
    }
  );

  // Notify the selected freelancer.
  await notifySafely({
    userId: acceptedOffer.freelancerId,
    type: "OFFER_ACCEPTED",
    message: `Your offer for "${request.title}" has been accepted.`,
    requestId: request._id,
  });

  return {
    offer: sanitizeOffer(acceptedOffer),
    request: sanitizeRequest(updatedRequest),
  };
}

// Reject a pending offer.
export async function rejectOffer(customerId, offerId) {
  const offer = await Offer.findById(offerId);

  if (!offer) {
    throw new AppError(
      "Offer not found.",
      404,
      "OFFER_NOT_FOUND"
    );
  }

  const request = await RepairRequest.findOne({
    _id: offer.requestId,
    customerId,
    removed: false,
  });

  if (!request) {
    throw new AppError(
      "Repair request not found.",
      404,
      "REQUEST_NOT_FOUND"
    );
  }

  if (request.status !== "Awaiting Offers") {
    throw new AppError(
      "This request is no longer accepting offers.",
      409,
      "REQUEST_NOT_OPEN"
    );
  }

  const rejectedOffer = await Offer.findOneAndUpdate(
    {
      _id: offerId,
      status: "Pending",
    },
    {
      $set: { status: "Rejected" },
    },
    {
      returnDocument: "after",
      runValidators: true,
    }
  );

  if (!rejectedOffer) {
    throw new AppError(
      "Only pending offers can be rejected.",
      409,
      "OFFER_NOT_PENDING"
    );
  }

  // Notify the freelancer about the rejected offer.
  await notifySafely({
    userId: rejectedOffer.freelancerId,
    type: "OFFER_REJECTED",
    message: `Your offer for "${request.title}" has been rejected.`,
    requestId: request._id,
  });

  return sanitizeOffer(rejectedOffer);
}
