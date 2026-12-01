
import {
    useQuery,
    useMutation,
    useQueryClient,
  } from "@tanstack/react-query";

  import { useAuth } from "@/context/AuthContext";
  import { notificationApi } from "@/lib/sallihhaApi";

  export const notificationKeys = {
    all: ["notifications"],

    list: (userId) => [
      "notifications",
      userId,
    ],
  };

  export function useNotifications() {
    const { currentUser, hydrated } = useAuth();
    const queryClient = useQueryClient();

    const userId = currentUser?.id;

    const enabled =
      hydrated && !!userId;

    const notificationsQuery = useQuery({
      queryKey: notificationKeys.list(userId),

      queryFn: async () => {
        const response =
          await notificationApi.list();

        return response.data;
      },

      enabled,
      staleTime: 0,
      retry: false,
      refetchInterval: 15000,
      refetchOnWindowFocus: true,
    });

    const refresh = async () => {
      await queryClient.invalidateQueries({
        queryKey: notificationKeys.list(userId),
      });
    };

    const markReadMutation = useMutation({
      mutationFn: (notificationId) =>
        notificationApi.markRead(notificationId),

      onSuccess: refresh,
    });

    const markAllReadMutation = useMutation({
      mutationFn: () =>
        notificationApi.markAllRead(),

      onSuccess: refresh,
    });

    const notifications =
      notificationsQuery.data?.notifications ?? [];

    const unreadCount =
      notificationsQuery.data?.unreadCount ?? 0;

    return {
      notifications,
      unreadCount,

      loading:
        !hydrated ||
        (enabled && notificationsQuery.isPending),

      error: notificationsQuery.error ?? null,

      busy:
        markReadMutation.isPending ||
        markAllReadMutation.isPending,

      markRead: markReadMutation.mutateAsync,

      markAllRead: markAllReadMutation.mutateAsync,

      refresh,

      retry: notificationsQuery.refetch,
    };
  }
