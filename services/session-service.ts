import { api } from '@/lib/api';
import { ActiveSession } from '@/types/auth';
import { APIResponse } from '@/types/api';

export const sessionService = {
    getSessions: async (): Promise<{ data: ActiveSession[] }> => {
        const response = await api.get<APIResponse<ActiveSession[]>>('/auth/sessions');
        return { data: response.data.data };
    },

    revokeSession: async (sessionId: string): Promise<void> => {
        await api.delete(`/auth/sessions/${sessionId}`);
    },

    revokeAllUserSessions: async (userId: string): Promise<void> => {
        await api.delete(`/auth/sessions/users/${userId}`);
    }
};
