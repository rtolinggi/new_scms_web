'use client';

import { useMemo, useState } from 'react';
import { usePathname } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { formatDistanceToNow } from 'date-fns';
import { useAuthStore } from '@/store/auth-store';
import { authService } from '@/services/auth-service';
import { notificationService } from '@/services/notification-service';
import { Bell, ShieldCheck, UserCircle } from 'lucide-react';
import type { NotificationItem } from '@/types/notification';
import { formatNotificationMessage } from '@/types/notification';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { ThemeToggle } from '@/components/theme-toggle';

function prettyTitle(pathname: string): string {
    if (pathname === '/dashboard') return 'Dashboard Overview';
    const parts = pathname.split('/').filter(Boolean).slice(1);
    if (parts.length === 0) return 'Dashboard';
    return parts[parts.length - 1]
        .replace(/\[|\]/g, '')
        .replace(/-/g, ' ')
        .replace(/\b\w/g, (char) => char.toUpperCase());
}

export function TopNavbar() {
    const pathname = usePathname();
    const { user, refreshToken, logout } = useAuthStore();
    const [readOverrides, setReadOverrides] = useState<Record<string, boolean>>({});
    const queryClient = useQueryClient();

    const { data } = useQuery({
        queryKey: ['notifications'],
        queryFn: () => notificationService.getNotifications({ page: 1, limit: 10 }),
    });
    const notifications = data?.data ?? [];

    const markAllMutation = useMutation({
        mutationFn: () => notificationService.markAllRead(),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['notifications'] });
        },
    });

    const pageTitle = useMemo(() => prettyTitle(pathname), [pathname]);
    const roleLabel = useMemo(() => user?.roles?.[0] ?? 'User', [user?.roles]);
    const unreadCount = notifications.filter((item) => !(readOverrides[item.id] ?? item.is_read)).length;

    const markReadMutation = useMutation({
        mutationFn: (id: string) => notificationService.markRead([id]),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['notifications'] });
        },
    });

    const markAllRead = async () => {
        const next: Record<string, boolean> = {};
        notifications.forEach((item) => {
            next[item.id] = true;
        });
        setReadOverrides(next);
        markAllMutation.mutate();
    };

    const handleMarkRead = (id: string) => {
        setReadOverrides((prev) => ({ ...prev, [id]: true }));
        markReadMutation.mutate(id);
    };

    const handleLogout = async () => {
        try {
            if (refreshToken) {
                await authService.logout(refreshToken);
            }
        } catch {
            // Clear local state even if backend logout fails.
        } finally {
            logout();
            window.location.href = '/login';
        }
    };

    return (
        <header className="sticky top-0 z-20 flex h-16 w-full items-center justify-between border-b border-border/70 bg-card/75 px-4 backdrop-blur-md md:px-6">
            <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/15 text-primary">
                    <ShieldCheck className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                    <h2 className="truncate text-sm font-semibold text-foreground md:text-base">{pageTitle}</h2>
                    <p className="truncate text-xs text-muted-foreground">
                        {roleLabel} workspace
                    </p>
                </div>
            </div>

            <div className="flex items-center gap-2">
                <ThemeToggle />

                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="relative rounded-xl text-muted-foreground hover:bg-muted/70">
                            <Bell className="h-5 w-5" />
                            {unreadCount > 0 && (
                                <span className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full bg-destructive animate-pulse-soft"></span>
                            )}
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent className="w-80 p-0" align="end">
                        <div className="flex items-center justify-between border-b px-4 py-3">
                            <DropdownMenuLabel className="p-0 text-sm font-semibold">Notifications</DropdownMenuLabel>
                            <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={markAllRead}>
                                Mark all read
                            </Button>
                        </div>
                        <div className="max-h-80 overflow-y-auto">
                            {notifications.length === 0 && (
                                <div className="px-4 py-6 text-center text-sm text-muted-foreground">
                                    No notifications yet.
                                </div>
                            )}
                            {notifications.map((item) => (
                                <NotificationRow
                                    key={item.id}
                                    item={item}
                                    isRead={readOverrides[item.id] ?? item.is_read}
                                    onMarkRead={handleMarkRead}
                                />
                            ))}
                        </div>
                    </DropdownMenuContent>
                </DropdownMenu>

                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="relative h-9 w-9 rounded-xl text-muted-foreground hover:bg-muted/70">
                            <UserCircle className="h-7 w-7 text-foreground" />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent className="w-56" align="end">
                        <DropdownMenuLabel className="font-normal">
                            <div className="flex flex-col space-y-1">
                                <p className="text-sm font-medium leading-none">{user?.name}</p>
                                <p className="text-xs leading-none text-muted-foreground">
                                    {user?.email}
                                </p>
                            </div>
                        </DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem>Profile Settings</DropdownMenuItem>
                        <DropdownMenuItem>Preferences</DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                            className="cursor-pointer text-red-600"
                            onClick={handleLogout}
                        >
                            Log out
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>
        </header>
    );
}

function NotificationRow({
    item,
    isRead,
    onMarkRead,
}: {
    item: NotificationItem;
    isRead: boolean;
    onMarkRead: (id: string) => void;
}) {
    const content = formatNotificationMessage(item);
    return (
        <button
            type="button"
            onClick={() => onMarkRead(item.id)}
            className={`w-full border-b px-4 py-3 text-left transition-colors ${isRead ? 'bg-transparent' : 'bg-primary/5 hover:bg-primary/10'}`}
        >
            <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                    <p className="text-sm font-semibold text-foreground">{content.title}</p>
                    <p className="text-xs text-muted-foreground">{content.message}</p>
                </div>
                {!isRead && <span className="mt-1 h-2 w-2 rounded-full bg-primary" />}
            </div>
            <p className="mt-2 text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                {formatDistanceToNow(new Date(item.created_at), { addSuffix: true })}
            </p>
        </button>
    );
}
