const API_BASE_URL = (
    import.meta.env.VITE_API_BASE_URL ||
    (import.meta.env.PROD
        ? "/api"
        : "http://localhost:5001/api")
).replace(/\/+$/, "");

export class ApiError extends Error {
    constructor(message, status, code, fields = {}) {
        super(message);

        this.name = "ApiError";
        this.status = status;
        this.code = code;
        this.fields = fields;
    }
}

export async function apiRequest(
    endpoint,
    {
        method = "GET",
        body,
        headers = {},
        signal,
    } = {}
) {
    const requestHeaders = new Headers(headers);

    requestHeaders.set(
        "Accept",
        "application/json"
    );

    const options = {
        method,
        credentials: "include",
        headers: requestHeaders,
        signal,
        cache: "no-store",
    };

    if (body !== undefined) {
        if (
            typeof FormData !== "undefined" &&
            body instanceof FormData
        ) {
            options.body = body;
        } else {
            requestHeaders.set(
                "Content-Type",
                "application/json"
            );

            options.body = JSON.stringify(body);
        }
    }

    let response;

    try {
        response = await fetch(
            `${API_BASE_URL}${endpoint}`,
            options
        );
    } catch (error) {
        if (error.name === "AbortError") {
            throw error;
        }

        throw new ApiError(
            "Unable to connect to the server. Please try again.",
            0,
            "NETWORK_ERROR"
        );
    }

    let payload;

    try {
        payload = await response.json();
    } catch {
        throw new ApiError(
            "The server returned an unexpected response.",
            response.status,
            "INVALID_RESPONSE"
        );
    }

    if (!response.ok || payload.success === false) {
        throw new ApiError(
            payload.error?.message ||
            "Something went wrong. Please try again.",
            response.status,
            payload.error?.code || "REQUEST_FAILED",
            payload.error?.fields || {}
        );
    }

    return payload;
}

export const api = {
    get(endpoint, options = {}) {
        return apiRequest(endpoint, {
            ...options,
            method: "GET",
        });
    },

    post(endpoint, body, options = {}) {
        return apiRequest(endpoint, {
            ...options,
            method: "POST",
            body,
        });
    },

    patch(endpoint, body, options = {}) {
        return apiRequest(endpoint, {
            ...options,
            method: "PATCH",
            body,
        });
    },

    delete(endpoint, options = {}) {
        return apiRequest(endpoint, {
            ...options,
            method: "DELETE",
        });
    },
};

export function getApiAssetUrl(resourcePath) {
    if (!resourcePath) return "";

    const isRelative = API_BASE_URL.startsWith("/");

    const origin = isRelative
        ? "https://placeholder.invalid"
        : new URL(API_BASE_URL).origin;

    try {
        const url = new URL(resourcePath, origin);

        if (
            url.origin !== origin ||
            !url.pathname.startsWith("/api/")
        ) {
            return "";
        }

        return isRelative
            ? `${url.pathname}${url.search}`
            : url.href;
    } catch {
        return "";
    }
}

export function getFormErrors(error) {
    if (error instanceof ApiError) {
        return Object.keys(error.fields).length
            ? error.fields
            : { form: error.message };
    }

    return {
        form: "Something went wrong. Please try again.",
    };
}
