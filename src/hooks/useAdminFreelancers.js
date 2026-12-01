
import { useQuery } from "@tanstack/react-query";

import { useAuth } from "@/context/AuthContext";
import { adminApi } from "@/lib/sallihhaApi";
import { adminKeys } from "./useAdminData";

export function useAdminFreelancers() {
  const { currentUser, hydrated } = useAuth();

  const userId = currentUser?.id;

  const enabled =
    hydrated &&
    !!userId &&
    currentUser?.role === "admin";

  const freelancersQuery = useQuery({
    queryKey: adminKeys.freelancers(userId),

    queryFn: async () => {
      const response = await adminApi.listFreelancers();
      return response.data.freelancers;
    },

    enabled,
    staleTime: 0,
    retry: false,
  });

  const categoriesQuery = useQuery({
    queryKey: adminKeys.categories(userId),

    queryFn: async () => {
      const response = await adminApi.listCategories();
      return response.data.categories;
    },

    enabled,
    staleTime: 0,
    retry: false,
  });

  const freelancers = freelancersQuery.data ?? [];
  const categories = categoriesQuery.data ?? [];

  const categoryName = (id) =>
    categories.find(
      (category) => category.id === id
    )?.name ?? "Repair category";

  const loading =
    !hydrated ||
    (enabled &&
      (
        freelancersQuery.isPending ||
        categoriesQuery.isPending
      ));

  const error =
    freelancersQuery.error ||
    categoriesQuery.error ||
    null;

  const retry = async () => {
    if (!enabled) return;

    await Promise.all([
      freelancersQuery.refetch(),
      categoriesQuery.refetch(),
    ]);
  };

  return {
    freelancers,
    categories,
    categoryName,
    loading,
    error,
    retry,
  };
}
