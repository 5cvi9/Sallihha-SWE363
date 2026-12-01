import Category from "../models/Category.js";

export function sanitizeCategory(category) {
  return {
    id: category._id.toString(),
    name: category.name,
    active: category.active,
  };
}

export async function getActiveCategories() {
  const categories = await Category.find({
    active: true,
  })
    .sort({ name: 1 })
    .lean();

  return categories.map(sanitizeCategory);
}
