'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { formatDistanceToNow } from 'date-fns';
import { Bell, CheckCheck } from 'lucide-react';

import { notificationService } from '@/services/notification-service';
import { formatNotificationMessage } from '@/types/notification';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export default function NotificationsPage() {
    const queryClient = useQueryClient();
    const [statusFilter, setStatusFilter] = useState<'all' | 'unread'>('all');

    const { data, isLoading, error } = useQuery({
        queryKey: ['notifications', statusFilter],
        queryFn: () =>
            notificationService.getNotifications({
                page: 1,
                limit: 20,
                unread_only: statusFilter === 'unread',
            }),
    });

    const markAllMutation = useMutation({
        mutationFn: () => notificationService.markAllRead(),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
    });

    const notifications = data?.data ?? [];

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Notifications</h1>
                    <p className="text-muted-foreground mt-2">
                        Review system alerts and investigation events.
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <Select value={statusFilter} onValueChange={(value) => setStatusFilter(value as 'all' | 'unread')}>
                        <SelectTrigger className="w-40">
                            <SelectValue placeholder="Filter" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All</SelectItem>
                            <SelectItem value="unread">Unread</SelectItem>
                        </SelectContent>
                    </Select>
                    <Button variant="outline" onClick={() => markAllMutation.mutate()} disabled={markAllMutation.isPending}>
                        <CheckCheck className="h-4 w-4 mr-2" />
                        Mark all read
                    </Button>
                </div>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Recent Notifications</CardTitle>
                    <CardDescription>Latest system updates for your account</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                    {isLoading && (
                        <div className="text-muted-foreground py-6 text-center">Loading notifications...</div>
                    )}
                    {error && (
                        <div className="text-destructive py-6 text-center">Failed to load notifications.</div>
                    )}
                    {!isLoading && !error && notifications.length === 0 && (
                        <div className="flex flex-col items-center justify-center py-10 text-muted-foreground">
                            <Bell className="h-10 w-10 mb-3" />
                            No notifications found.
                        </div>
                    )}
                    {!isLoading && !error && notifications.length > 0 && (
                        notifications.map((item) => {
                            const content = formatNotificationMessage(item);
                            return (
                                <div
                                    key={item.id}
                                    className={`rounded-2xl border px-4 py-4 ${item.is_read ? 'bg-card' : 'border-primary/30 bg-primary/5'}`}
                                >
                                    <div className="flex items-start justify-between gap-4">
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <h3 className="text-sm font-semibold text-foreground">{content.title}</h3>
                                                {!item.is_read && <Badge variant="default">New</Badge>}
                                            </div>
                                            <p className="text-sm text-muted-foreground mt-1">{content.message}</p>
                                        </div>
                                        <span className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                                            {formatDistanceToNow(new Date(item.created_at), { addSuffix: true })}
                                        </span>
                                    </div>
                                </div>
                            );
                        })
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
