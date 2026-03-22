import { api } from '@/lib/api';
import { Role } from '@/types/user';
import { APIResponse } from '@/types/api';

export const roleService = {
    getRoles: async (): Promise<{ data: Role[] }> => {
        const response = await api.get<APIResponse<Role[]>>('/roles');
        return { data: response.data.data };
    },

    getRoleById: async (id: string): Promise<{ data: Role }> => {
        const response = await api.get<APIResponse<Role>>(`/roles/${id}`);
        return { data: response.data.data };
    },

    assignPermission: async (roleId: string, permissionCode: string): Promise<{ data: Role }> => {
        const response = await api.post<APIResponse<Role>>(`/roles/${roleId}/permissions`, {
            permission: permissionCode,
        });
        return { data: response.data.data };
    },

    removePermission: async (roleId: string, permissionCode: string): Promise<{ data: Role }> => {
        const response = await api.delete<APIResponse<Role>>(`/roles/${roleId}/permissions`, {
            data: { permission: permissionCode },
        });
        return { data: response.data.data };
    },
};
