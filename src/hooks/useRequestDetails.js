import {
    useQuery,
    useQueries,
    useMutation,
    useQueryClient,
  } from "@tanstack/react-query";

  import { useAuth } from "@/context/AuthContext";

  import {
    customerApi,
    categoryApi,
  } from "@/lib/sallihhaApi";

  import { customerKeys } from "./useCustomerData";

  export const requestDetailKeys = {
    detail: (userId, requestId) => [
      "customer",
      userId,
      "request",
      requestId,
    ],

    review: (userId, requestId) => [
      "customer",
      userId,
      "review",
      requestId,
    ],

    freelancer: (userId, freelancerId) => [
      "customer",
      userId,
      "freelancer",
      freelancerId,
    ],
  };

  export function useRequestDetails(requestId) {
    const { currentUser, hydrated } = useAuth();

    const queryClient = useQueryClient();

    const userId = currentUser?.id;

    const enabled =
      hydrated &&
      !!userId &&
      currentUser?.role === "customer" &&
      !!requestId;

    // Retrieve the customer's repair request.
    const requestQuery = useQuery({
      queryKey: requestDetailKeys.detail(
        userId,
        requestId
      ),

      queryFn: async () => {
        const response =
          await customerApi.getRequest(requestId);

        return response.data.request;
      },

      enabled,
      staleTime: 0,
      retry: false,
    });

    const request = requestQuery.data ?? null;

    // Retrieve all visible offers for this request.
    const offersQuery = useQuery({
      queryKey: customerKeys.offers(
        userId,
        requestId
      ),

      queryFn: async () => {
        const response =
          await customerApi.listOffers(requestId);

        return response.data.offers;
      },

      enabled: enabled && !!request,
      staleTime: 0,
      retry: false,
    });

    const offers = offersQuery.data ?? [];

    // Retrieve active repair categories.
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

    const categories = categoriesQuery.data ?? [];

    const category =
      categories.find(
        (item) => item.id === request?.categoryId
      )?.name ?? "Repair category";

    // Retrieve the review only for completed repairs.
    const reviewEnabled =
      enabled &&
      request?.status === "Closed" &&
      request?.outcome === "Completed";

    const reviewQuery = useQuery({
      queryKey: requestDetailKeys.review(
        userId,
        requestId
      ),

      queryFn: async () => {
        const response =
          await customerApi.getReview(requestId);

        return response.data.review;
      },

      enabled: reviewEnabled,
      staleTime: 0,
      retry: false,
    });

    // Collect unique freelancer IDs.
    const freelancerIds = [
      ...new Set(
        [
          ...offers.map(
            (offer) => offer.freelancerId
          ),

          request?.assignedFreelancerId,
        ].filter(Boolean)
      ),
    ];

    // Retrieve freelancer profiles and rating summaries.
    const freelancerQueries = useQueries({
      queries: freelancerIds.map(
        (freelancerId) => ({
          queryKey: requestDetailKeys.freelancer(
            userId,
            freelancerId
          ),

          queryFn: async () => {
            const response =
              await customerApi.getFreelancerProfile(
                freelancerId
              );

            return response.data.profile;
          },

          enabled,
          staleTime: 30_000,
          retry: false,
        })
      ),
    });

    const freelancers = Object.fromEntries(
      freelancerIds.map((freelancerId, index) => [
        freelancerId,
        freelancerQueries[index]?.data ?? null,
      ])
    );

    const getFreelancer = (freelancerId) =>
      freelancers[freelancerId] ?? null;

    const getFreelancerRating = (freelancerId) =>
      getFreelancer(freelancerId)?.rating ?? null;

    const assignedFreelancer = getFreelancer(
      request?.assignedFreelancerId
    );

    const acceptedOffer =
      offers.find(
        (offer) =>
          offer.id === request?.acceptedOfferId
      ) ?? null;

    // Refresh affected data after successful mutations.
    const refresh = async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: requestDetailKeys.detail(
            userId,
            requestId
          ),
        }),

        queryClient.invalidateQueries({
          queryKey: customerKeys.requests(userId),
        }),

        queryClient.invalidateQueries({
          queryKey: customerKeys.offers(
            userId,
            requestId
          ),
        }),

        queryClient.invalidateQueries({
          queryKey: requestDetailKeys.review(
            userId,
            requestId
          ),
        }),

        queryClient.invalidateQueries({
          queryKey: [
            "customer",
            userId,
            "freelancer",
          ],
        }),
      ]);
    };

    // Accept an offer.
    const acceptMutation = useMutation({
      mutationFn: (offerId) =>
        customerApi.acceptOffer(offerId),

      onSuccess: refresh,
    });

    // Reject an offer.
    const rejectMutation = useMutation({
      mutationFn: (offerId) =>
        customerApi.rejectOffer(offerId),

      onSuccess: refresh,
    });

    // Record the customer's device outcome.
    const outcomeMutation = useMutation({
      mutationFn: (outcome) =>
        customerApi.chooseOutcome(
          requestId,
          outcome
        ),

      onSuccess: refresh,
    });

    // Submit a review for a completed repair.
    const reviewMutation = useMutation({
      mutationFn: (input) =>
        customerApi.submitReview(
          requestId,
          input
        ),

      onSuccess: refresh,
    });

    const loading =
      !hydrated ||
      (enabled &&
        (
          requestQuery.isPending ||
          categoriesQuery.isPending ||
          (!!request && offersQuery.isPending)
        ));

    const error =
      requestQuery.error ||
      offersQuery.error ||
      categoriesQuery.error ||
      null;

    const busy =
      acceptMutation.isPending ||
      rejectMutation.isPending ||
      outcomeMutation.isPending ||
      reviewMutation.isPending;

    const retry = async () => {
      const results = await Promise.all([
        requestQuery.refetch(),
        categoriesQuery.refetch(),
      ]);

      if (results[0].data) {
        await offersQuery.refetch();
      }
    };

    return {
      currentUser,

      request,
      offers,
      categories,
      category,

      freelancers,
      getFreelancer,
      getFreelancerRating,
      assignedFreelancer,
      acceptedOffer,

      freelancerLoading:
        freelancerQueries.some(
          (query) => query.isPending
        ),

      review: reviewQuery.data ?? null,
      reviewLoading:
        reviewEnabled && reviewQuery.isPending,

      reviewError: reviewQuery.error,

      retryReview: () => reviewQuery.refetch(),

      loading,
      error,
      busy,
      retry,
      refresh,

      acceptOffer: acceptMutation.mutateAsync,
      rejectOffer: rejectMutation.mutateAsync,
      chooseOutcome: outcomeMutation.mutateAsync,
      submitReview: reviewMutation.mutateAsync,
    };
  }
