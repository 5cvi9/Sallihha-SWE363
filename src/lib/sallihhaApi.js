import { api } from "./api.js";

const id = (value) => encodeURIComponent(value);

// Public categories
export const categoryApi = {
    list: () => api.get("/categories"),
};

// Customer repair requests
export const customerApi = {
    listRequests: () =>
        api.get("/requests"),

    getRequest: (requestId) =>
        api.get(`/requests/${id(requestId)}`),

    createRequest: (formData) =>
        api.post("/requests", formData),

    listOffers: (requestId) =>
        api.get(`/requests/${id(requestId)}/offers`),

    acceptOffer: (offerId) =>
        api.patch(`/offers/${id(offerId)}/accept`),

    rejectOffer: (offerId) =>
        api.patch(`/offers/${id(offerId)}/reject`),

    chooseOutcome: (requestId, outcome) =>
        api.patch(`/requests/${id(requestId)}/outcome`, {
            outcome,
        }),

    submitReview: (requestId, input) =>
        api.post(`/requests/${id(requestId)}/review`, input),

    getReview: (requestId) =>
        api.get(`/requests/${id(requestId)}/review`),

    getFreelancerProfile: (freelancerId) =>
        api.get(`/freelancers/${id(freelancerId)}`),

    getFreelancerReviews: (freelancerId) =>
        api.get(`/freelancers/${id(freelancerId)}/reviews`),
};

// Freelancer operations
export const freelancerApi = {
    getProfile: () =>
        api.get("/freelancer/profile"),

    updateProfile: (input) =>
        api.patch("/freelancer/profile", input),

    listRequests: () =>
        api.get("/freelancer/requests"),

    getRequest: (requestId) =>
        api.get(`/freelancer/requests/${id(requestId)}`),

    submitOffer: (requestId, input) =>
        api.post(
            `/freelancer/requests/${id(requestId)}/offers`,
            input
        ),

    listOffers: () =>
        api.get("/freelancer/offers"),

    withdrawOffer: (offerId) =>
        api.patch(
            `/freelancer/offers/${id(offerId)}/withdraw`
        ),

    listRepairs: () =>
        api.get("/freelancer/repairs"),

    getRepair: (requestId) =>
        api.get(`/freelancer/repairs/${id(requestId)}`),

    updateStage: (requestId, input) =>
        api.patch(
            `/freelancer/repairs/${id(requestId)}/stage`,
            input
        ),

    completeRepair: (requestId) =>
        api.patch(
            `/freelancer/repairs/${id(requestId)}/complete`
        ),

    markUnrepairable: (requestId) =>
        api.patch(
            `/freelancer/repairs/${id(requestId)}/unrepairable`
        ),
};

// Administrator operations
export const adminApi = {
    getDashboard: () =>
        api.get("/admin/dashboard"),

    listUsers: () =>
        api.get("/admin/users"),

    getUser: (userId) =>
        api.get(`/admin/users/${id(userId)}`),

    updateUserStatus: (userId, status) =>
        api.patch(`/admin/users/${id(userId)}/status`, {
            status,
        }),

    listFreelancers: () =>
        api.get("/admin/freelancers"),

    getFreelancer: (freelancerId) =>
        api.get(`/admin/freelancers/${id(freelancerId)}`),

    listCategories: () =>
        api.get("/admin/categories"),

    createCategory: (name) =>
        api.post("/admin/categories", { name }),

    updateCategory: (categoryId, input) =>
        api.patch(
            `/admin/categories/${id(categoryId)}`,
            input
        ),

    deleteCategory: (categoryId) =>
        api.delete(`/admin/categories/${id(categoryId)}`),

    listReports: (status) =>
        api.get(
            status
                ? `/admin/reports?status=${encodeURIComponent(status)}`
                : "/admin/reports"
        ),

    getReport: (reportId) =>
        api.get(`/admin/reports/${id(reportId)}`),

    reviewReport: (reportId) =>
        api.patch(`/admin/reports/${id(reportId)}/review`),

    resolveReport: (reportId, action, note) =>
        api.patch(
            `/admin/reports/${id(reportId)}/resolve`,
            { action, note }
        ),

    listAuditLogs: () =>
        api.get("/admin/audit-logs"),
};

// Notification operations
export const notificationApi = {
    list: () =>
        api.get("/notifications"),

    markRead: (notificationId) =>
        api.patch(
            `/notifications/${id(notificationId)}/read`
        ),

    markAllRead: () =>
        api.patch("/notifications/read-all"),
};

// Report operations
export const reportApi = {
    list: () =>
        api.get("/reports"),

    submit: (input) =>
        api.post("/reports", input),
};
