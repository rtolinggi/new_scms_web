import { api } from '@/lib/api';
import { User, Role } from '@/types/user';
import { APIResponse } from '@/types/api';

interface FetchUsersParams {
    page?: number;
    limit?: number;
    search?: string;
}

export interface PaginatedResponse<T> {
    data: T[];
    total: number;
    page: number;
    limit: number;
    total_pages: number;
}

export const userService = {
    getUsers: async (params?: FetchUsersParams): Promise<PaginatedResponse<User>> => {
        const response = await api.get<APIResponse<{ users: User[]; total: number; page: number; limit: number; total_pages?: number }>>('/users', { params });
        const r = response.data.data;
        return {
            data: r.users || [],
            total: r.total || 0,
            page: r.page || 1,
            limit: r.limit || 10,
            total_pages: r.total_pages || Math.ceil((r.total || 0) / (r.limit || 10))
        };
    },

    getUserById: async (id: string): Promise<{ data: User }> => {
        const response = await api.get<APIResponse<User>>(`/users/${id}`);
        return { data: response.data.data };
    },

    createUser: async (userData: Partial<User>): Promise<{ data: User }> => {
        const response = await api.post<APIResponse<User>>('/users', userData);
        return { data: response.data.data };
    },

    updateUser: async (id: string, userData: Partial<User>): Promise<{ data: User }> => {
        const response = await api.put<APIResponse<User>>(`/users/${id}`, userData);
        return { data: response.data.data };
    },

    assignRoles: async (id: string, roles: string[]): Promise<void> => {
        await api.post(`/users/${id}/roles`, { roles });
    },

    updateStatus: async (id: string, status: string): Promise<void> => {
        await api.patch(`/users/${id}/status`, { status });
    },

    deleteUser: async (id: string): Promise<void> => {
        await api.delete(`/users/${id}`);
    },

    getRoles: async (): Promise<{ data: Role[] }> => {
        const response = await api.get<APIResponse<Role[]>>('/roles');
        return { data: response.data.data };
    }
};
