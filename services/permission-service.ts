import { api } from '@/lib/api';
import { Permission } from '@/types/user';
import { APIResponse } from '@/types/api';

export const permissionService = {
    getPermissions: async (): Promise<{ data: Permission[] }> => {
        const response = await api.get<APIResponse<Permission[]>>('/permissions');
        return { data: response.data.data };
    },
};
