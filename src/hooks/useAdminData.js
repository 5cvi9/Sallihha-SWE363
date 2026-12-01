
import {
    useQuery,
    useQueryClient,
    useMutation,
  } from "@tanstack/react-query";

  import { useAuth } from "@/context/AuthContext";
  import { adminApi } from "@/lib/sallihhaApi";

  export const adminKeys = {
    all: (userId) => ["admin", userId],

    dashboard: (userId) => [
      "admin", userId, "dashboard",
    ],

    users: (userId) => [
      "admin", userId, "users",
    ],

    categories: (userId) => [
      "admin", userId, "categories",
    ],

    freelancers: (userId) => [
      "admin", userId, "freelancers",
    ],

    reports: (userId, status = "all") => [
      "admin", userId, "reports", status,
    ],

    auditLogs: (userId) => [
      "admin", userId, "audit-logs",
    ],
  };

  // --------------------------------
  // Admin Dashboard
  // --------------------------------

  export function useAdminData() {
    const { currentUser, hydrated } = useAuth();
    const queryClient = useQueryClient();

    const userId = currentUser?.id;

    const enabled =
      hydrated &&
      !!userId &&
      currentUser?.role === "admin";

    const dashboardQuery = useQuery({
      queryKey: adminKeys.dashboard(userId),

      queryFn: async () => {
        const response = await adminApi.getDashboard();
        return response.data;
      },

      enabled,
      staleTime: 0,
      retry: false,
    });

    const dashboard = dashboardQuery.data;

    const requests = dashboard?.requests ?? [];

    const categories = (dashboard?.byCategory ?? []).map(
      (category) => ({
        id: category.categoryId,
        name: category.name,
        count: category.count,
      })
    );

    const categoryName = (categoryId) =>
      categories.find(
        (category) => category.id === categoryId
      )?.name ?? "Repair category";

    const loading =
      !hydrated ||
      (enabled && dashboardQuery.isPending);

    const error = dashboardQuery.error ?? null;

    const retry = () => {
      if (!enabled) return;
      return dashboardQuery.refetch();
    };

    const refresh = async () => {
      await queryClient.invalidateQueries({
        queryKey: adminKeys.all(userId),
      });
    };

    return {
      currentUser,
      dashboard,
      requests,
      categories,
      categoryName,
      loading,
      error,
      retry,
      refresh,
    };
  }

  // --------------------------------
  // Admin Users Management
  // --------------------------------

  export function useAdminUsers(selectedId = null) {
    const { currentUser, hydrated } = useAuth();
    const queryClient = useQueryClient();

    const userId = currentUser?.id;

    const enabled =
      hydrated &&
      !!userId &&
      currentUser?.role === "admin";

    // Retrieve customer and freelancer accounts
    const usersQuery = useQuery({
      queryKey: adminKeys.users(userId),

      queryFn: async () => {
        const response = await adminApi.listUsers();
        return response.data.users;
      },

      enabled,
      staleTime: 0,
      retry: false,
    });

    // Retrieve repair categories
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

    // Retrieve selected user details
    const detailQuery = useQuery({
      queryKey: [
        "admin",
        userId,
        "user",
        selectedId,
      ],

      queryFn: async () => {
        const response = await adminApi.getUser(selectedId);
        return response.data.user;
      },

      enabled: enabled && !!selectedId,
      staleTime: 0,
      retry: false,
    });

    // Suspend or reactivate a user account
    const statusMutation = useMutation({
      mutationFn: ({ id, status }) =>
        adminApi.updateUserStatus(id, status),

      onSettled: async () => {
        await queryClient.invalidateQueries({
          queryKey: adminKeys.all(userId),
        });
      },
    });

    const categories = categoriesQuery.data ?? [];

    const categoryName = (id) =>
      categories.find(
        (category) => category.id === id
      )?.name ?? "Repair category";

    const loading =
      !hydrated ||
      (enabled &&
        (
          usersQuery.isPending ||
          categoriesQuery.isPending
        ));

    const error =
      usersQuery.error ||
      categoriesQuery.error ||
      null;

    const retry = async () => {
      if (!enabled) return;

      await Promise.all([
        usersQuery.refetch(),
        categoriesQuery.refetch(),
      ]);
    };

    return {
      users: usersQuery.data ?? [],
      detail: detailQuery.data ?? null,
      categories,
      categoryName,

      loading,
      error,

      detailLoading:
        enabled &&
        !!selectedId &&
        detailQuery.isPending,

      detailError: detailQuery.error,

      busy: statusMutation.isPending,

      updateUserStatus: statusMutation.mutateAsync,

      retry,
    };
  }
