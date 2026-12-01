
import {
    useQuery,
    useMutation,
    useQueryClient,
  } from "@tanstack/react-query";

  import { useAuth } from "@/context/AuthContext";
  import { adminApi } from "@/lib/sallihhaApi";
  import { adminKeys } from "./useAdminData";

  export function useAdminReports() {
    const { currentUser, hydrated } = useAuth();
    const queryClient = useQueryClient();

    const userId = currentUser?.id;

    const enabled =
      hydrated &&
      !!userId &&
      currentUser?.role === "admin";

    const reportsQuery = useQuery({
      queryKey: adminKeys.reports(userId, "all"),
      queryFn: async () => {
        const response = await adminApi.listReports("all");
        return response.data.reports;
      },
      enabled,
      staleTime: 0,
      retry: false,
    });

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

    const refresh = async () => {
      await Promise.all(
        ["admin", "customer", "freelancer", "notifications", "reports"]
          .map((key) =>
            queryClient.invalidateQueries({
              queryKey: [key],
            })
          )
      );
    };

    const reviewMutation = useMutation({
      mutationFn: (id) => adminApi.reviewReport(id),
      onSuccess: refresh,
    });

    const resolveMutation = useMutation({
      mutationFn: ({ id, action, note }) =>
        adminApi.resolveReport(id, action, note),
      onSuccess: refresh,
    });

    const users = usersQuery.data ?? [];

    const userName = (id) =>
      users.find((user) => user.id === id)?.name ??
      id ??
      "Unknown user";

    const retry = async () => {
      if (!enabled) return;

      await Promise.all([
        reportsQuery.refetch(),
        usersQuery.refetch(),
      ]);
    };

    return {
      reports: reportsQuery.data ?? [],
      userName,

      loading:
        !hydrated ||
        (enabled &&
          (reportsQuery.isPending || usersQuery.isPending)),

      error:
        reportsQuery.error ||
        usersQuery.error ||
        null,

      busy:
        reviewMutation.isPending ||
        resolveMutation.isPending,

      reviewReport: reviewMutation.mutateAsync,
      resolveReport: resolveMutation.mutateAsync,
      retry,
    };
  }
