
import {
    useQuery,
    useMutation,
    useQueryClient,
  } from "@tanstack/react-query";

  import { useAuth } from "@/context/AuthContext";
  import { freelancerApi } from "@/lib/sallihhaApi";

  export const freelancerKeys = {
    all: (userId) => [
      "freelancer",
      userId,
    ],

    requests: (userId) => [
      "freelancer",
      userId,
      "requests",
    ],

    request: (userId, requestId) => [
      "freelancer",
      userId,
      "request",
      requestId,
    ],

    offers: (userId) => [
      "freelancer",
      userId,
      "offers",
    ],

    repairs: (userId) => [
      "freelancer",
      userId,
      "repairs",
    ],

    repair: (userId, requestId) => [
      "freelancer",
      userId,
      "repair",
      requestId,
    ],

    profile: (userId) => [
      "freelancer",
      userId,
      "profile",
    ],
  };

  export function useFreelancerData() {
    const { currentUser, hydrated } = useAuth();
    const queryClient = useQueryClient();

    const userId = currentUser?.id;

    const enabled =
      hydrated &&
      !!userId &&
      currentUser?.role === "freelancer";

    // Matching repair requests
    const requestsQuery = useQuery({
      queryKey: freelancerKeys.requests(userId),

      queryFn: async () => {
        const response =
          await freelancerApi.listRequests();

        return response.data.requests;
      },

      enabled,
      staleTime: 0,
      retry: false,
    });

    // Freelancer's own offers
    const offersQuery = useQuery({
      queryKey: freelancerKeys.offers(userId),

      queryFn: async () => {
        const response =
          await freelancerApi.listOffers();

        return response.data.offers;
      },

      enabled,
      staleTime: 0,
      retry: false,
    });

    // Assigned repairs
    const repairsQuery = useQuery({
      queryKey: freelancerKeys.repairs(userId),

      queryFn: async () => {
        const response =
          await freelancerApi.listRepairs();

        return response.data.repairs;
      },

      enabled,
      staleTime: 0,
      retry: false,
    });

    // Profile, categories and rating
    const profileQuery = useQuery({
      queryKey: freelancerKeys.profile(userId),

      queryFn: async () => {
        const response =
          await freelancerApi.getProfile();

        return response.data;
      },

      enabled,
      staleTime: 0,
      retry: false,
    });

    const requests = requestsQuery.data ?? [];
    const offers = offersQuery.data ?? [];
    const repairs = repairsQuery.data ?? [];

    const profile =
      profileQuery.data?.profile ?? currentUser;

    const categories =
      profileQuery.data?.categories ?? [];

    const rating =
      profileQuery.data?.rating ?? {
        average: 0,
        count: 0,
      };

    const pendingOffers = offers.filter(
      (offer) => offer.status === "Pending"
    );

    const activeRepairs = repairs.filter(
      (repair) =>
        repair.status === "In Progress" ||
        repair.status === "Awaiting Customer Decision"
    );

    const closedRepairs = repairs.filter(
      (repair) => repair.status === "Closed"
    );

    const myCategories = categories.filter(
      (category) =>
        (profile?.categoryIds ?? []).includes(
          category.id
        )
    );

    const categoryName = (categoryId) =>
      categories.find(
        (category) => category.id === categoryId
      )?.name ?? "Repair category";

    const getPendingOffer = (requestId) =>
      pendingOffers.find(
        (offer) => offer.requestId === requestId
      ) ?? null;

    const loading =
      !hydrated ||
      (enabled &&
        (
          requestsQuery.isPending ||
          offersQuery.isPending ||
          repairsQuery.isPending ||
          profileQuery.isPending
        ));

    const error =
      requestsQuery.error ||
      offersQuery.error ||
      repairsQuery.error ||
      profileQuery.error ||
      null;

    const refresh = async () => {
      await queryClient.invalidateQueries({
        queryKey: freelancerKeys.all(userId),
      });
    };

    const retry = async () => {
      if (!enabled) return;

      await Promise.all([
        requestsQuery.refetch(),
        offersQuery.refetch(),
        repairsQuery.refetch(),
        profileQuery.refetch(),
      ]);
    };

    // Submit an offer
    const submitOfferMutation = useMutation({
      mutationFn: ({ requestId, input }) =>
        freelancerApi.submitOffer(
          requestId,
          input
        ),

      onSuccess: refresh,
    });

    // Withdraw an offer
    const withdrawOfferMutation = useMutation({
      mutationFn: (offerId) =>
        freelancerApi.withdrawOffer(offerId),

      onSuccess: refresh,
    });

    // Update repair progress
    const stageMutation = useMutation({
      mutationFn: ({ requestId, input }) =>
        freelancerApi.updateStage(
          requestId,
          input
        ),

      onSuccess: refresh,
    });

    // Complete repair
    const completeMutation = useMutation({
      mutationFn: (requestId) =>
        freelancerApi.completeRepair(requestId),

      onSuccess: refresh,
    });

    // Mark repair as unrepairable
    const unrepairableMutation = useMutation({
      mutationFn: (requestId) =>
        freelancerApi.markUnrepairable(requestId),

      onSuccess: refresh,
    });

    const busy =
      submitOfferMutation.isPending ||
      withdrawOfferMutation.isPending ||
      stageMutation.isPending ||
      completeMutation.isPending ||
      unrepairableMutation.isPending;

    return {
      currentUser,
      profile,

      requests,
      offers,
      repairs,
      categories,
      myCategories,
      rating,

      pendingOffers,
      activeRepairs,
      closedRepairs,

      categoryName,
      getPendingOffer,

      loading,
      error,
      busy,

      refresh,
      retry,

      submitOffer:
        submitOfferMutation.mutateAsync,

      withdrawOffer:
        withdrawOfferMutation.mutateAsync,

      updateStage:
        stageMutation.mutateAsync,

      completeRepair:
        completeMutation.mutateAsync,

      markUnrepairable:
        unrepairableMutation.mutateAsync,
    };
  }
