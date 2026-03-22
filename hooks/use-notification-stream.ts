'use client';

import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import { notificationService } from '@/services/notification-service';
import { useAuthStore } from '@/store/auth-store';

export function useNotificationStream() {
    const queryClient = useQueryClient();
    const accessToken = useAuthStore((state) => state.accessToken);

    useEffect(() => {
        if (!accessToken) {
            return undefined;
        }

        const stream = notificationService.connectStream(accessToken);
        const handleNotification = () => {
            queryClient.invalidateQueries({ queryKey: ['notifications'] });
        };

        stream.addEventListener('notification', handleNotification);

        return () => {
            stream.removeEventListener('notification', handleNotification);
            stream.close();
        };
    }, [accessToken, queryClient]);
}
