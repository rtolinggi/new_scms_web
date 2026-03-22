import { api } from '@/lib/api';
import type { NotificationListResponse, NotificationStreamEvent, UnreadCountResponse } from '@/types/notification';

const API_URL = (api.defaults.baseURL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/api/v1').replace(/\/$/, '');

export const notificationService = {
    getNotifications: async (params?: { page?: number; limit?: number; is_read?: boolean }): Promise<NotificationListResponse> => {
        const search = new URLSearchParams();
        if (params?.page) search.append('page', params.page.toString());
        if (params?.limit) search.append('limit', params.limit.toString());
        if (params?.is_read !== undefined) search.append('is_read', String(params.is_read));

        const queryString = search.toString();
        const response = await api.get<NotificationListResponse>(queryString ? `/notifications?${queryString}` : '/notifications');
        return response.data;
    },

    getUnreadCount: async (): Promise<UnreadCountResponse> => {
        const response = await api.get<UnreadCountResponse>('/notifications/unread-count');
        return response.data;
    },

    markRead: async (notificationIds: string[]): Promise<{ success: boolean; message?: string; data?: { updated: number } }> => {
        const response = await api.post('/notifications/read', { notification_ids: notificationIds });
        return response.data;
    },

    markOneRead: async (notificationId: string): Promise<{ success: boolean; message?: string; data?: { updated: number } }> => {
        const response = await api.patch(`/notifications/${notificationId}/read`);
        return response.data;
    },

    markAllRead: async (): Promise<{ success: boolean; message?: string; data?: { updated: number } }> => {
        const response = await api.patch('/notifications/read-all');
        return response.data;
    },

    connectStream: (accessToken: string): EventSource => {
        const streamUrl = `${API_URL}/notifications/stream?access_token=${encodeURIComponent(accessToken)}`;
        return new EventSource(streamUrl, { withCredentials: true });
    },

    parseStreamEvent: (event: MessageEvent<string>): NotificationStreamEvent | null => {
        try {
            return JSON.parse(event.data) as NotificationStreamEvent;
        } catch {
            return null;
        }
    },
};
