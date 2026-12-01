import Review from "../models/Review.js";
import RepairRequest from "../models/RepairRequest.js";
import User from "../models/User.js";

import AppError from "../utils/AppError.js";

export function sanitizeReview(review) {
  return {
    id: review._id.toString(),
    requestId: review.requestId.toString(),
    customerId: review.customerId.toString(),
    freelancerId: review.freelancerId.toString(),
    rating: review.rating,
    text: review.text,
    createdAt: review.createdAt,
  };
}

export async function createReview(
  customerId,
  requestId,
  input
) {
  const request = await RepairRequest.findOne({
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

  if (
    request.status !== "Closed" ||
    request.outcome !== "Completed" ||
    !request.assignedFreelancerId
  ) {
    throw new AppError(
      "Only completed repairs can be reviewed.",
      409,
      "REVIEW_NOT_ALLOWED"
    );
  }

  const existing = await Review.exists({
    requestId,
  });

  if (existing) {
    throw new AppError(
      "You have already reviewed this repair.",
      409,
      "REVIEW_ALREADY_EXISTS"
    );
  }

  try {
    const review = await Review.create({
      requestId,
      customerId,
      freelancerId: request.assignedFreelancerId,
      rating: input.rating,
      text: input.text,
    });

    return sanitizeReview(review);
  } catch (error) {
    if (error.code === 11000) {
      throw new AppError(
        "You have already reviewed this repair.",
        409,
        "REVIEW_ALREADY_EXISTS"
      );
    }

    throw error;
  }
}

export async function getRequestReview(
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

  const review = await Review.findOne({
    requestId,
    customerId,
  }).lean();

  return review ? sanitizeReview(review) : null;
}

export async function getFreelancerReviews(
  freelancerId
) {
  const freelancer = await User.exists({
    _id: freelancerId,
    role: "freelancer",
    status: "Active",
  });

  if (!freelancer) {
    throw new AppError(
      "Freelancer not found.",
      404,
      "FREELANCER_NOT_FOUND"
    );
  }

  const reviews = await Review.find({
    freelancerId,
  })
    .sort({ createdAt: -1 })
    .lean();

  const count = reviews.length;

  const average = count
    ? Math.round(
        (reviews.reduce(
          (sum, review) => sum + review.rating,
          0
        ) / count) * 10
      ) / 10
    : 0;

  return {
    average,
    count,
    reviews: reviews.map((review) => ({
      id: review._id.toString(),
      rating: review.rating,
      text: review.text,
      createdAt: review.createdAt,
    })),
  };
}
