import { api } from '@/lib/api';
import type { NotificationItem } from '@/types/notification';

interface NotificationListResponse {
    success: boolean;
    message: string;
    data: NotificationItem[];
    pagination: {
        total: number;
        page: number;
        limit: number;
        total_pages: number;
    };
}

export const notificationService = {
    getNotifications: async (params?: { page?: number; limit?: number; unread_only?: boolean }): Promise<NotificationListResponse> => {
        const search = new URLSearchParams();
        if (params?.page) search.append('page', params.page.toString());
        if (params?.limit) search.append('limit', params.limit.toString());
        if (params?.unread_only) search.append('unread_only', 'true');

        const response = await api.get<NotificationListResponse>(`/notifications?${search.toString()}`);
        return response.data;
    },

    markRead: async (notificationIds: string[]): Promise<{ success: boolean; message?: string; data?: { updated: number } }> => {
        const response = await api.post('/notifications/read', { notification_ids: notificationIds });
        return response.data;
    },

    markAllRead: async (): Promise<{ success: boolean; message?: string; data?: { updated: number } }> => {
        const response = await api.post('/notifications/read-all');
        return response.data;
    },
};
