
import {
    useQuery,
    useMutation,
    useQueryClient,
  } from "@tanstack/react-query";

  import { useAuth } from "@/context/AuthContext";
  import { adminApi } from "@/lib/sallihhaApi";
  import { adminKeys } from "./useAdminData";

  export function useAdminCategories() {
    const { currentUser, hydrated } = useAuth();
    const queryClient = useQueryClient();

    const userId = currentUser?.id;

    const enabled =
      hydrated &&
      !!userId &&
      currentUser?.role === "admin";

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

    const refresh = async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["admin"],
        }),

        queryClient.invalidateQueries({
          queryKey: ["categories"],
        }),

        queryClient.invalidateQueries({
          queryKey: ["freelancer"],
        }),

        queryClient.invalidateQueries({
          queryKey: ["customer"],
        }),
      ]);
    };

    const createMutation = useMutation({
      mutationFn: (name) =>
        adminApi.createCategory(name),

      onSuccess: refresh,
    });

    const updateMutation = useMutation({
      mutationFn: ({ id, input }) =>
        adminApi.updateCategory(id, input),

      onSuccess: refresh,
    });

    const removeMutation = useMutation({
      mutationFn: (id) =>
        adminApi.deleteCategory(id),

      onSuccess: refresh,
    });

    return {
      categories: categoriesQuery.data ?? [],

      loading:
        !hydrated ||
        (enabled && categoriesQuery.isPending),

      error: categoriesQuery.error,

      busy:
        createMutation.isPending ||
        updateMutation.isPending ||
        removeMutation.isPending,

      createCategory: createMutation.mutateAsync,

      updateCategory: updateMutation.mutateAsync,

      removeCategory: removeMutation.mutateAsync,

      retry: () => categoriesQuery.refetch(),
    };
  }
