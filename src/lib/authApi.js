import { api } from "./api.js";

export const authApi = {
    async register(input) {
        return api.post("/auth/register", input);
    },

    async activate(token) {
        return api.post("/auth/activate", {
            token,
        });
    },

    async resendActivation(email) {
        return api.post("/auth/resend-activation", {
            email,
        });
    },

    async login(email, password) {
        return api.post("/auth/login", {
            email,
            password,
        });
    },

    async me(options = {}) {
        return api.get("/auth/me", options);
    },

    async logout() {
        return api.post("/auth/logout");
    },
};
