import {
    useQuery,
    useQueries,
  } from "@tanstack/react-query";

  import { useAuth } from "@/context/AuthContext";

  import {
    customerApi,
    categoryApi,
  } from "@/lib/sallihhaApi";

  export const customerKeys = {
    requests: (userId) => [
      "customer",
      userId,
      "requests",
    ],

    offers: (userId, requestId) => [
      "customer",
      userId,
      "offers",
      requestId,
    ],

    categories: ["categories", "active"],
  };

  export function useCustomerData() {
    const { currentUser, hydrated } = useAuth();

    const userId = currentUser?.id;

    const enabled =
      hydrated &&
      !!userId &&
      currentUser?.role === "customer";

    const requestsQuery = useQuery({
      queryKey: customerKeys.requests(userId),

      queryFn: async () => {
        const response =
          await customerApi.listRequests();

        return response.data.requests;
      },

      enabled,
      staleTime: 0,
      retry: false,
    });

    const categoriesQuery = useQuery({
      queryKey: customerKeys.categories,

      queryFn: async () => {
        const response = await categoryApi.list();

        return response.data.categories;
      },

      enabled,
      staleTime: 60_000,
      retry: false,
    });

    const requests = requestsQuery.data ?? [];
    const categories = categoriesQuery.data ?? [];

    const awaitingRequests = requests.filter(
      (request) =>
        request.status === "Awaiting Offers" &&
        !request.removed
    );

    const offerQueries = useQueries({
      queries: awaitingRequests.map((request) => ({
        queryKey: customerKeys.offers(
          userId,
          request.id
        ),

        queryFn: async () => {
          const response =
            await customerApi.listOffers(request.id);

          return response.data.offers;
        },

        enabled,
        staleTime: 0,
        retry: false,
      })),
    });

    const offers = offerQueries.flatMap(
      (query) => query.data ?? []
    );

    const loading =
      !hydrated ||
      (enabled &&
        (
          requestsQuery.isPending ||
          categoriesQuery.isPending ||
          offerQueries.some(
            (query) => query.isPending
          )
        ));

    const error =
      requestsQuery.error ||
      categoriesQuery.error ||
      offerQueries.find(
        (query) => query.isError
      )?.error ||
      null;

    const categoryName = (categoryId) =>
      categories.find(
        (category) => category.id === categoryId
      )?.name ?? "Repair category";

    const retry = async () => {
      await Promise.all([
        requestsQuery.refetch(),
        categoriesQuery.refetch(),
        ...offerQueries.map(
          (query) => query.refetch()
        ),
      ]);
    };

    return {
      currentUser,
      requests,
      categories,
      offers,
      categoryName,
      loading,
      error,
      retry,
    };
  }
