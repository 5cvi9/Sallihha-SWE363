import RepairRequest from "../models/RepairRequest.js";
import Category from "../models/Category.js";
import User from "../models/User.js";

import AppError from "../utils/AppError.js";

import {
  savePhotos,
  deletePhotos,
  getStoredPhoto,
} from "../utils/photoStorage.js";

export function sanitizeRequest(request) {
  const id = request._id.toString();

  return {
    id,
    customerId: request.customerId.toString(),
    categoryId: request.categoryId.toString(),
    title: request.title,
    deviceModel: request.deviceModel,
    description: request.description,

    photos: request.photos.map(
      (filename) =>
        `/api/requests/${id}/photos/${filename}`
    ),

    status: request.status,
    stage: request.stage ?? null,

    assignedFreelancerId:
      request.assignedFreelancerId?.toString() ?? null,

    acceptedOfferId:
      request.acceptedOfferId?.toString() ?? null,

    outcome: request.outcome ?? null,
    history: request.history,
    closedAt: request.closedAt ?? null,
    removed: request.removed,
    createdAt: request.createdAt,
    updatedAt: request.updatedAt,
  };
}

// --------------------
// Create Repair Request
// --------------------

export async function createRepairRequest(
  customerId,
  input,
  files
) {
  const category = await Category.findOne({
    _id: input.categoryId,
    active: true,
  });

  if (!category) {
    throw new AppError(
      "Select an active device category.",
      400,
      "INVALID_CATEGORY",
      {
        categoryId:
          "This repair category is unavailable.",
      }
    );
  }

  const savedPhotos = await savePhotos(files);

  let request;

  try {
    request = await RepairRequest.create({
      customerId,
      categoryId: category._id,
      title: input.title,
      deviceModel: input.deviceModel,
      description: input.description,
      photos: savedPhotos,

      status: "Awaiting Offers",
      stage: null,
      assignedFreelancerId: null,
      acceptedOfferId: null,
      outcome: null,
      closedAt: null,
      removed: false,

      history: [
        {
          label: "Request posted",
          at: new Date(),
        },
      ],
    });
  } catch (error) {
    await deletePhotos(savedPhotos);

    throw error;
  }

  return sanitizeRequest(request);
}

// --------------------
// List Customer Requests
// --------------------

export async function getCustomerRequests(customerId) {
  const requests = await RepairRequest.find({
    customerId,
  })
    .sort({ createdAt: -1 })
    .lean();

  return requests.map(sanitizeRequest);
}

// --------------------
// Customer Request Details
// --------------------

export async function getCustomerRequest(
  customerId,
  requestId
) {
  const request = await RepairRequest.findOne({
    _id: requestId,
    customerId,
  }).lean();

  if (!request) {
    throw new AppError(
      "Repair request not found.",
      404,
      "REQUEST_NOT_FOUND"
    );
  }

  let freelancerContact = null;

  // Contact information is available only to
  // the request owner after an offer is accepted.
  if (
    !request.removed &&
    request.assignedFreelancerId &&
    request.acceptedOfferId &&
    request.status !== "Awaiting Offers"
  ) {
    const freelancer = await User.findOne({
      _id: request.assignedFreelancerId,
      role: "freelancer",
      status: "Active",
    })
      .select("name phone")
      .lean();

    if (freelancer) {
      freelancerContact = {
        id: freelancer._id.toString(),
        name: freelancer.name,
        phone: freelancer.phone,
      };
    }
  }

  return {
    ...sanitizeRequest(request),
    freelancerContact,
  };
}

// --------------------
// Secure Photo Retrieval
// --------------------

export async function getRequestPhoto(
  user,
  requestId,
  filename
) {
  if (
    typeof filename !== "string" ||
    !/^[a-f0-9-]{36}\.(jpg|png|webp)$/.test(filename)
  ) {
    throw new AppError(
      "Photo not found.",
      404,
      "PHOTO_NOT_FOUND"
    );
  }

  const request = await RepairRequest.findById(
    requestId
  ).lean();

  if (
    !request ||
    !request.photos.includes(filename)
  ) {
    throw new AppError(
      "Photo not found.",
      404,
      "PHOTO_NOT_FOUND"
    );
  }

  const userId = user._id.toString();

  const isOwner =
    user.role === "customer" &&
    request.customerId.toString() === userId;

  const isAssignedFreelancer =
    user.role === "freelancer" &&
    request.assignedFreelancerId?.toString() === userId;

  const isRelevantFreelancer =
    user.role === "freelancer" &&
    !request.removed &&
    request.status === "Awaiting Offers" &&
    (user.categoryIds || []).some(
      (id) =>
        id.toString() === request.categoryId.toString()
    );

  const isAdmin = user.role === "admin";

  if (
    !isOwner &&
    !isAssignedFreelancer &&
    !isRelevantFreelancer &&
    !isAdmin
  ) {
    throw new AppError(
      "Photo not found.",
      404,
      "PHOTO_NOT_FOUND"
    );
  }

  const photo = await getStoredPhoto(filename);

  if (!photo) {
    throw new AppError(
      "Photo not found.",
      404,
      "PHOTO_NOT_FOUND"
    );
  }

  return photo;
}
