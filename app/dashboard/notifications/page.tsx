'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { formatDistanceToNow } from 'date-fns';
import { Bell, CheckCheck, ChevronLeft, ChevronRight } from 'lucide-react';

import { notificationService } from '@/services/notification-service';
import { formatNotificationMessage, getNotificationHref } from '@/types/notification';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export default function NotificationsPage() {
    const router = useRouter();
    const queryClient = useQueryClient();
    const [statusFilter, setStatusFilter] = useState<'all' | 'read' | 'unread'>('all');
    const [page, setPage] = useState(1);
    const limit = 12;

    const isReadFilter = useMemo(() => {
        if (statusFilter === 'read') return true;
        if (statusFilter === 'unread') return false;
        return undefined;
    }, [statusFilter]);

    const { data, isLoading, error } = useQuery({
        queryKey: ['notifications', 'page', statusFilter, page],
        queryFn: () =>
            notificationService.getNotifications({
                page,
                limit,
                is_read: isReadFilter,
            }),
    });

    const { data: unreadData } = useQuery({
        queryKey: ['notifications', 'unread-count'],
        queryFn: () => notificationService.getUnreadCount(),
    });

    const markAllMutation = useMutation({
        mutationFn: () => notificationService.markAllRead(),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
    });

    const markOneMutation = useMutation({
        mutationFn: (id: string) => notificationService.markOneRead(id),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
    });

    const notifications = data?.data ?? [];
    const pagination = data?.pagination;
    const unreadCount = unreadData?.data.count ?? 0;

    const handleOpen = async (id: string, href: string, isRead: boolean) => {
        if (!isRead) {
            await markOneMutation.mutateAsync(id);
        }
        router.push(href);
    };

    return (
        <div className="space-y-6">
            <section className="flex flex-wrap items-center justify-between gap-4 rounded-[28px] border border-border/70 bg-[linear-gradient(135deg,rgba(59,130,246,0.08),rgba(255,255,255,0.94))] px-6 py-6 shadow-[0_18px_60px_rgba(15,23,42,0.06)]">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Notifications</h1>
                    <p className="mt-2 text-muted-foreground">Review workflow alerts and system updates for your account.</p>
                </div>
                <div className="flex items-center gap-3">
                    <Badge variant="secondary" className="rounded-full px-3 py-1 text-xs">
                        {unreadCount} unread
                    </Badge>
                    <Select
                        value={statusFilter}
                        onValueChange={(value) => {
                            setStatusFilter(value as 'all' | 'read' | 'unread');
                            setPage(1);
                        }}
                    >
                        <SelectTrigger className="w-40 rounded-2xl">
                            <SelectValue placeholder="Filter" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All</SelectItem>
                            <SelectItem value="read">Read</SelectItem>
                            <SelectItem value="unread">Unread</SelectItem>
                        </SelectContent>
                    </Select>
                    <Button variant="outline" className="rounded-2xl" onClick={() => markAllMutation.mutate()} disabled={markAllMutation.isPending}>
                        <CheckCheck className="mr-2 h-4 w-4" />
                        Mark all read
                    </Button>
                </div>
            </section>

            <Card>
                <CardHeader>
                    <CardTitle>Recent Notifications</CardTitle>
                    <CardDescription>Latest workflow updates, review outcomes, and assignment changes.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    {isLoading && <div className="py-8 text-center text-muted-foreground">Loading notifications...</div>}
                    {error && <div className="py-8 text-center text-destructive">Failed to load notifications.</div>}
                    {!isLoading && !error && notifications.length === 0 && (
                        <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                            <Bell className="mb-3 h-10 w-10" />
                            No notifications found.
                        </div>
                    )}
                    {!isLoading && !error && notifications.length > 0 && (
                        notifications.map((item) => {
                            const content = formatNotificationMessage(item);
                            const href = getNotificationHref(item);
                            return (
                                <div
                                    key={item.id}
                                    className={`rounded-3xl border px-5 py-4 transition-colors ${item.is_read ? 'border-border/60 bg-card' : 'border-primary/30 bg-primary/5'}`}
                                >
                                    <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                                        <div className="space-y-2">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <h3 className="text-sm font-semibold text-foreground">{content.title}</h3>
                                                <Badge variant={item.is_read ? 'outline' : 'default'}>{item.is_read ? 'Read' : 'Unread'}</Badge>
                                                <Badge variant="secondary">{item.event_type.replace(/_/g, ' ')}</Badge>
                                            </div>
                                            <p className="text-sm text-muted-foreground">{content.message}</p>
                                            <p className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
                                                {formatDistanceToNow(new Date(item.created_at), { addSuffix: true })}
                                            </p>
                                        </div>
                                        <div className="flex flex-wrap gap-2 md:justify-end">
                                            {!item.is_read && (
                                                <Button variant="outline" className="rounded-2xl" onClick={() => markOneMutation.mutate(item.id)}>
                                                    Mark read
                                                </Button>
                                            )}
                                            <Button variant="ghost" className="rounded-2xl" onClick={() => void handleOpen(item.id, href, item.is_read)}>
                                                Open
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            );
                        })
                    )}

                    {pagination && pagination.total_pages > 1 && (
                        <div className="flex items-center justify-between pt-2">
                            <p className="text-sm text-muted-foreground">
                                Page {pagination.page} of {pagination.total_pages}
                            </p>
                            <div className="flex items-center gap-2">
                                <Button variant="outline" className="rounded-2xl" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page <= 1}>
                                    <ChevronLeft className="mr-2 h-4 w-4" />
                                    Previous
                                </Button>
                                <Button variant="outline" className="rounded-2xl" onClick={() => setPage((current) => current + 1)} disabled={page >= pagination.total_pages}>
                                    Next
                                    <ChevronRight className="ml-2 h-4 w-4" />
                                </Button>
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
