import {
    createContext,
    useContext,
    useCallback,
    useEffect,
    useRef,
    useState,
} from "react";

import { authApi } from "@/lib/authApi";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [currentUser, setCurrentUser] = useState(null);
    const [hydrated, setHydrated] = useState(false);
    const [sessionError, setSessionError] = useState(null);

    const sessionVersion = useRef(0);

    const refreshSession = useCallback(async (options = {}) => {
        const version = ++sessionVersion.current;

        try {
            const response = await authApi.me(options);

            if (
                options.signal?.aborted ||
                version !== sessionVersion.current
            ) {
                return null;
            }

            const user = response.data.user;

            setCurrentUser(user);
            setSessionError(null);

            return user;
        } catch (error) {
            if (
                error.name === "AbortError" ||
                options.signal?.aborted
            ) {
                throw error;
            }

            if (version !== sessionVersion.current) {
                return null;
            }

            setCurrentUser(null);

            if (
                error.status === 401 ||
                error.status === 403
            ) {
                setSessionError(null);
                return null;
            }

            setSessionError(
                error.message || "Unable to restore your session."
            );

            throw error;
        } finally {
            if (
                !options.signal?.aborted &&
                version === sessionVersion.current
            ) {
                setHydrated(true);
            }
        }
    }, []);

    useEffect(() => {
        const controller = new AbortController();

        refreshSession({
            signal: controller.signal,
        }).catch(() => { });

        return () => controller.abort();
    }, [refreshSession]);

    const signIn = useCallback(async (email, password) => {
        const version = ++sessionVersion.current;

        try {
            const response = await authApi.login(email, password);

            const user = response.data.user;

            if (version === sessionVersion.current) {
                setCurrentUser(user);
                setSessionError(null);
            }

            return user;
        } finally {
            if (version === sessionVersion.current) {
                setHydrated(true);
            }
        }
    }, []);

    const signOut = useCallback(async () => {
        const version = ++sessionVersion.current;

        try {
            await authApi.logout();
        } catch (error) {
            if (error.status !== 401) {
                throw error;
            }
        }

        if (version === sessionVersion.current) {
            setCurrentUser(null);
            setSessionError(null);
            setHydrated(true);
        }
    }, []);

    const clearSession = useCallback(() => {
        sessionVersion.current++;

        setCurrentUser(null);
        setSessionError(null);
        setHydrated(true);
    }, []);

    return (
        <AuthContext.Provider
            value={{
                currentUser,
                hydrated,
                sessionError,
                signIn,
                signOut,
                refreshSession,
                clearSession,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);

    if (!context) {
        throw new Error(
            "useAuth must be used inside AuthProvider."
        );
    }

    return context;
}
