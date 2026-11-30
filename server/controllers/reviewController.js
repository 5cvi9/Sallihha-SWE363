import {
    createReview,
    getRequestReview,
    getFreelancerReviews,
  } from "../services/reviewService.js";

  export async function submitReview(req, res, next) {
    try {
      const review = await createReview(
        req.user._id,
        req.params.id,
        req.validatedBody
      );

      return res.status(201).json({
        success: true,
        message: "Review submitted successfully.",
        data: { review },
      });
    } catch (error) {
      next(error);
    }
  }

  export async function getReview(req, res, next) {
    try {
      const review = await getRequestReview(
        req.user._id,
        req.params.id
      );

      return res.status(200).json({
        success: true,
        data: { review },
      });
    } catch (error) {
      next(error);
    }
  }

  export async function listFreelancerReviews(
    req,
    res,
    next
  ) {
    try {
      const result = await getFreelancerReviews(
        req.params.id
      );

      return res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }
