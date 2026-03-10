import axios from 'axios';
import { api } from '@/lib/api';
import { LoginResponse, ActiveSession } from '@/types/auth';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1';

export interface RefreshTokenResponse {
    success: boolean;
    message?: string;
    data: {
        access_token: string;
        expires_in: number;
    };
}

export const authService = {
    /**
     * Silently refresh the access token using a stored refresh token.
     * Uses a plain axios instance (not `api`) to avoid triggering the 401
     * interceptor in a loop during session restore.
     */
    refresh: async (refreshToken: string): Promise<RefreshTokenResponse> => {
        const response = await axios.post<RefreshTokenResponse>(
            `${API_URL}/auth/refresh`,
            { refresh_token: refreshToken },
            { withCredentials: true }
        );
        return response.data;
    },

    login: async (email: string, password: string): Promise<LoginResponse> => {
        const response = await api.post<LoginResponse>('/auth/login', {
            email,
            password,
        });
        return response.data;
    },

    logout: async (refreshToken: string): Promise<void> => {
        await api.post('/auth/logout', { refresh_token: refreshToken });
    },

    logoutAll: async (): Promise<void> => {
        await api.post('/auth/logout-all');
    },

    getSessions: async (): Promise<{ success: boolean; data: ActiveSession[] }> => {
        const response = await api.get('/auth/sessions');
        return response.data;
    },
};
