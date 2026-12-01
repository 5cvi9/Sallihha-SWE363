import RepairRequest from "../models/RepairRequest.js";
import User from "../models/User.js";
import Category from "../models/Category.js";
import Review from "../models/Review.js";

import AppError from "../utils/AppError.js";

import { sanitizeRequest } from "./requestService.js";
import { sanitizeUser } from "./authService.js";

// --------------------
// Relevant Requests
// --------------------

function relevantRequestFilter(user) {
  return {
    categoryId: {
      $in: user.categoryIds || [],
    },
    status: "Awaiting Offers",
    removed: false,
  };
}

export async function getRelevantRequests(user) {
  const requests = await RepairRequest.find(
    relevantRequestFilter(user)
  )
    .sort({ createdAt: -1 })
    .lean();

  return requests.map(sanitizeRequest);
}

export async function getRelevantRequest(user, requestId) {
  const request = await RepairRequest.findOne({
    _id: requestId,
    ...relevantRequestFilter(user),
  }).lean();

  if (!request) {
    throw new AppError(
      "Repair request not found.",
      404,
      "REQUEST_NOT_FOUND"
    );
  }

  return sanitizeRequest(request);
}

// --------------------
// Assigned Repairs
// --------------------

export async function getAssignedRepairs(userId) {
  const requests = await RepairRequest.find({
    assignedFreelancerId: userId,
  })
    .sort({ updatedAt: -1 })
    .lean();

  return requests.map(sanitizeRequest);
}


export async function getAssignedRepair(userId, requestId) {
  const request = await RepairRequest.findOne({
    _id: requestId,
    assignedFreelancerId: userId,
  }).lean();

  if (!request) {
    throw new AppError(
      "Repair not found.",
      404,
      "REPAIR_NOT_FOUND"
    );
  }

  const customer = await User.findOne({
    _id: request.customerId,
    role: "customer",
  })
    .select("name phone")
    .lean();

  return {
    ...sanitizeRequest(request),

    customerContact: customer
      ? {
          id: customer._id.toString(),
          name: customer.name,
          phone: customer.phone || "",
        }
      : null,
  };
}


// --------------------
// Profile Helpers
// --------------------

async function getRatingSummary(freelancerId) {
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

  const distribution = {
    1: 0,
    2: 0,
    3: 0,
    4: 0,
    5: 0,
  };

  for (const review of reviews) {
    distribution[review.rating]++;
  }

  return {
    average,
    count,
    distribution,

    reviews: reviews.map((review) => ({
      id: review._id.toString(),
      rating: review.rating,
      text: review.text,
      createdAt: review.createdAt,
    })),
  };
}

function sanitizePublicProfile(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    city: user.city || "",
    bio: user.bio || "",
    categoryIds: (user.categoryIds || []).map(
      (id) => id.toString()
    ),
    joinedAt: user.joinedAt,
  };
}

// --------------------
// Own Profile
// --------------------

export async function getOwnProfile(userId) {
  const user = await User.findOne({
    _id: userId,
    role: "freelancer",
    status: "Active",
  }).lean();

  if (!user) {
    throw new AppError(
      "Freelancer profile not found.",
      404,
      "FREELANCER_NOT_FOUND"
    );
  }

  const [categories, rating] = await Promise.all([
    Category.find({
      $or: [
        { active: true },
        { _id: { $in: user.categoryIds } },
      ],
    })
      .sort({ name: 1 })
      .lean(),

    getRatingSummary(userId),
  ]);

  return {
    profile: sanitizeUser(user),

    categories: categories.map((category) => ({
      id: category._id.toString(),
      name: category.name,
      active: category.active,
    })),

    rating: {
      average: rating.average,
      count: rating.count,
    },
  };
}

// --------------------
// Update Own Profile
// --------------------

export async function updateOwnProfile(userId, input) {
  const user = await User.findOne({
    _id: userId,
    role: "freelancer",
    status: "Active",
  });

  if (!user) {
    throw new AppError(
      "Freelancer profile not found.",
      404,
      "FREELANCER_NOT_FOUND"
    );
  }

  if (
    !Array.isArray(input.categoryIds) ||
    input.categoryIds.length === 0
  ) {
    throw new AppError(
      "Select at least one repair category.",
      400,
      "INVALID_CATEGORIES"
    );
  }

  const categories = await Category.find({
    _id: { $in: input.categoryIds },
  }).lean();

  if (categories.length !== input.categoryIds.length) {
    throw new AppError(
      "One or more repair categories do not exist.",
      400,
      "INVALID_CATEGORIES",
      {
        categoryIds: "Select valid repair categories.",
      }
    );
  }

  const existingCategoryIds = new Set(
    user.categoryIds.map((id) => id.toString())
  );

  const hasNewInactiveCategory = categories.some(
    (category) =>
      !category.active &&
      !existingCategoryIds.has(
        category._id.toString()
      )
  );

  if (hasNewInactiveCategory) {
    throw new AppError(
      "Inactive categories cannot be newly selected.",
      400,
      "INACTIVE_CATEGORY",
      {
        categoryIds:
          "Select active repair categories.",
      }
    );
  }

  const updated = await User.findOneAndUpdate(
    {
      _id: userId,
      role: "freelancer",
      status: "Active",
      updatedAt: user.updatedAt,
    },
    {
      $set: {
        name: input.name,
        phone: input.phone,
        city: input.city,
        bio: input.bio,
        categoryIds: input.categoryIds,
      },
    },
    {
      returnDocument: "after",
      runValidators: true,
    }
  );

  if (!updated) {
    throw new AppError(
      "Your profile has changed. Refresh and try again.",
      409,
      "PROFILE_STATE_CHANGED"
    );
  }

  return sanitizeUser(updated);
}

// --------------------
// Public Freelancer Profile
// --------------------

export async function getPublicFreelancerProfile(
  freelancerId
) {
  const user = await User.findOne({
    _id: freelancerId,
    role: "freelancer",
    status: "Active",
  })
    .select(
      "name city bio categoryIds joinedAt"
    )
    .lean();

  if (!user) {
    throw new AppError(
      "This freelancer profile is unavailable.",
      404,
      "FREELANCER_NOT_FOUND"
    );
  }

  const [categories, rating, closedRepairs] =
    await Promise.all([
      Category.find({
        _id: { $in: user.categoryIds },
      })
        .sort({ name: 1 })
        .lean(),

      getRatingSummary(freelancerId),

      RepairRequest.countDocuments({
        assignedFreelancerId: freelancerId,
        status: "Closed",
      }),
    ]);

  return {
    ...sanitizePublicProfile(user),

    categories: categories.map((category) => ({
      id: category._id.toString(),
      name: category.name,
      active: category.active,
    })),

    closedRepairs,

    rating: {
      average: rating.average,
      count: rating.count,
      distribution: rating.distribution,
    },

    reviews: rating.reviews,
  };
}
