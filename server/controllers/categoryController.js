import {
    getActiveCategories,
  } from "../services/categoryService.js";

  export async function listActiveCategories(req, res, next) {
    try {
      const categories = await getActiveCategories();

      return res.status(200).json({
        success: true,
        data: {
          categories,
        },
      });
    } catch (error) {
      next(error);
    }
  }
