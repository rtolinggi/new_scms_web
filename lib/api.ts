import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { useAuthStore } from '@/store/auth-store';

// The base API URL defaults to standard port 8000 for backend
export const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/api/v1';

export const api = axios.create({
    baseURL: API_URL,
    timeout: 10000,
    withCredentials: true,
});

// Remove default Content-Type header - it will be set per request
// This is important for FormData uploads
delete api.defaults.headers.common['Content-Type'];

// Add a request interceptor
api.interceptors.request.use(
    (config) => {
        const accessToken = useAuthStore.getState().accessToken;

        // Set Authorization header if token exists
        if (accessToken) {
            config.headers.Authorization = `Bearer ${accessToken}`;
        }

        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

type RetryRequestConfig = InternalAxiosRequestConfig & { _retry?: boolean };
type FailedQueueItem = {
    resolve: (token: string) => void;
    reject: (error: unknown) => void;
};

let isRefreshing = false;
let failedQueue: FailedQueueItem[] = [];

const processQueue = (error: unknown, token: string | null = null) => {
    failedQueue.forEach((prom) => {
        if (error) {
            prom.reject(error);
        } else {
            prom.resolve(token as string);
        }
    });

    failedQueue = [];
};

// Add a response interceptor
api.interceptors.response.use(
    (response) => {
        return response;
    },
    async (error: AxiosError) => {
        const originalRequest = error.config as RetryRequestConfig | undefined;
        if (!originalRequest) {
            return Promise.reject(error);
        }

        // If error is 401 and it's not a retry request
        const isAuthEndpoint =
            originalRequest.url?.includes('/auth/login') ||
            originalRequest.url?.includes('/auth/refresh');
        if (error.response?.status === 401 && !originalRequest._retry && !isAuthEndpoint) {
            if (isRefreshing) {
                return new Promise<string>(function (resolve, reject) {
                    failedQueue.push({ resolve, reject });
                })
                    .then((token) => {
                        originalRequest.headers.Authorization = `Bearer ${token}`;
                        return api(originalRequest);
                    })
                    .catch((err) => {
                        return Promise.reject(err);
                    });
            }

            originalRequest._retry = true;
            isRefreshing = true;

            try {
                const refreshToken = useAuthStore.getState().refreshToken;
                if (!refreshToken) {
                    throw new Error('No refresh token available');
                }

                const response = await axios.post<{ data: { access_token: string } }>(
                    `${API_URL}/auth/refresh`,
                    { refresh_token: refreshToken },
                    { withCredentials: true }
                );

                const newAccessToken = response.data.data.access_token;

                // Update the token in Zustand
                useAuthStore.getState().setToken(newAccessToken);

                // Process queue
                processQueue(null, newAccessToken);

                // Retry original request
                originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
                return api(originalRequest);

            } catch (err: unknown) {
                processQueue(err, null);
                // Refresh failed, logout user
                useAuthStore.getState().logout();

                // If we are in the browser, redirect to login
                if (typeof window !== 'undefined') {
                    window.location.href = '/login';
                }

                return Promise.reject(err);
            } finally {
                isRefreshing = false;
            }
        }

        return Promise.reject(error);
    }
);

export default api;

