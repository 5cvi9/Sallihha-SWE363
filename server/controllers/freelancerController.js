import {
    getRelevantRequests,
    getRelevantRequest,
    getAssignedRepairs,
    getAssignedRepair,
    getOwnProfile,
    updateOwnProfile,
    getPublicFreelancerProfile,
  } from "../services/freelancerService.js";

  export async function listRelevantRequests(req, res, next) {
    try {
      const requests = await getRelevantRequests(req.user);

      return res.status(200).json({
        success: true,
        data: { requests },
      });
    } catch (error) {
      next(error);
    }
  }

  export async function getRelevantRequestDetails(
    req,
    res,
    next
  ) {
    try {
      const request = await getRelevantRequest(
        req.user,
        req.params.id
      );

      return res.status(200).json({
        success: true,
        data: { request },
      });
    } catch (error) {
      next(error);
    }
  }

  export async function listAssignedRepairs(req, res, next) {
    try {
      const repairs = await getAssignedRepairs(
        req.user._id
      );

      return res.status(200).json({
        success: true,
        data: { repairs },
      });
    } catch (error) {
      next(error);
    }
  }


export async function getAssignedRepairDetails(
  req,
  res,
  next
) {
  try {
    const repair = await getAssignedRepair(
      req.user._id,
      req.params.id
    );

    res.set("Cache-Control", "private, no-store");

    return res.status(200).json({
      success: true,
      data: { repair },
    });
  } catch (error) {
    next(error);
  }
}


  // Retrieve the authenticated freelancer's profile.
  export async function getProfile(req, res, next) {
    try {
      const result = await getOwnProfile(req.user._id);

      res.set("Cache-Control", "no-store");

      return res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  // Update the authenticated freelancer's profile.
  export async function updateProfile(req, res, next) {
    try {
      const profile = await updateOwnProfile(
        req.user._id,
        req.validatedBody
      );

      res.set("Cache-Control", "no-store");

      return res.status(200).json({
        success: true,
        message: "Profile updated successfully.",
        data: { profile },
      });
    } catch (error) {
      next(error);
    }
  }

  // Retrieve a freelancer's public profile.
  export async function getPublicProfile(req, res, next) {
    try {
      const profile = await getPublicFreelancerProfile(
        req.params.id
      );

      res.set("Cache-Control", "private, no-store");

      return res.status(200).json({
        success: true,
        data: { profile },
      });
    } catch (error) {
      next(error);
    }
  }
