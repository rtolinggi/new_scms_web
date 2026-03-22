'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { formatDistanceToNow } from 'date-fns';
import { Bell, ShieldCheck, UserCircle } from 'lucide-react';

import { useAuthStore } from '@/store/auth-store';
import { useNotificationStream } from '@/hooks/use-notification-stream';
import { authService } from '@/services/auth-service';
import { notificationService } from '@/services/notification-service';
import type { NotificationItem } from '@/types/notification';
import { formatNotificationMessage, getNotificationHref } from '@/types/notification';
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
    const router = useRouter();
    const { user, refreshToken, logout } = useAuthStore();
    const [readOverrides, setReadOverrides] = useState<Record<string, boolean>>({});
    const queryClient = useQueryClient();
    useNotificationStream();

    const { data } = useQuery({
        queryKey: ['notifications', 'dropdown'],
        queryFn: () => notificationService.getNotifications({ page: 1, limit: 8 }),
    });

    const { data: unreadData } = useQuery({
        queryKey: ['notifications', 'unread-count'],
        queryFn: () => notificationService.getUnreadCount(),
        refetchInterval: 30000,
    });

    const notifications = data?.data ?? [];
    const unreadCount = unreadData?.data.count ?? notifications.filter((item) => !(readOverrides[item.id] ?? item.is_read)).length;

    const markAllMutation = useMutation({
        mutationFn: () => notificationService.markAllRead(),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['notifications'] });
        },
    });

    const markReadMutation = useMutation({
        mutationFn: (id: string) => notificationService.markOneRead(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['notifications'] });
        },
    });

    const pageTitle = useMemo(() => prettyTitle(pathname), [pathname]);
    const roleLabel = useMemo(() => user?.roles?.[0] ?? 'User', [user?.roles]);

    const markAllRead = () => {
        const next: Record<string, boolean> = {};
        notifications.forEach((item) => {
            next[item.id] = true;
        });
        setReadOverrides(next);
        markAllMutation.mutate();
    };

    const handleNotificationClick = (item: NotificationItem) => {
        setReadOverrides((prev) => ({ ...prev, [item.id]: true }));
        markReadMutation.mutate(item.id);
        router.push(getNotificationHref(item));
    };

    const handleLogout = async () => {
        try {
            if (refreshToken) {
                await authService.logout(refreshToken);
            }
        } catch {
            // Keep local logout even if remote logout fails.
        } finally {
            logout();
            window.location.href = '/login';
        }
    };

    return (
        <header className="sticky top-0 z-20 flex h-20 w-full items-center justify-between border-b border-border/70 bg-card/70 px-4 backdrop-blur-xl md:px-6">
            <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(59,130,246,0.08),transparent_28%,transparent_72%,rgba(14,165,233,0.08))]" />
            <div className="relative flex min-w-0 items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/12 text-primary shadow-inner ring-1 ring-primary/10">
                    <ShieldCheck className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-muted-foreground/80">SCMS workspace</p>
                    <h2 className="truncate text-base font-semibold text-foreground md:text-lg">{pageTitle}</h2>
                    <p className="truncate text-xs text-muted-foreground">{roleLabel} workspace</p>
                </div>
            </div>

            <div className="relative flex items-center gap-2">
                <ThemeToggle />

                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="relative rounded-2xl border border-transparent text-muted-foreground transition-all hover:border-border hover:bg-muted/70 hover:text-foreground">
                            <Bell className="h-5 w-5" />
                            {unreadCount > 0 && (
                                <span className="absolute -right-0.5 -top-0.5 flex min-h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-destructive-foreground">
                                    {unreadCount > 99 ? '99+' : unreadCount}
                                </span>
                            )}
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent className="w-96 overflow-hidden rounded-2xl border-border/70 p-0 shadow-xl" align="end">
                        <div className="flex items-center justify-between border-b px-4 py-3">
                            <DropdownMenuLabel className="p-0 text-sm font-semibold">Notifications</DropdownMenuLabel>
                            <Button variant="ghost" size="sm" className="h-7 rounded-xl text-xs" onClick={markAllRead}>
                                Mark all read
                            </Button>
                        </div>
                        <div className="max-h-96 overflow-y-auto">
                            {notifications.length === 0 && (
                                <div className="px-4 py-6 text-center text-sm text-muted-foreground">No notifications yet.</div>
                            )}
                            {notifications.map((item) => (
                                <NotificationRow
                                    key={item.id}
                                    item={item}
                                    isRead={readOverrides[item.id] ?? item.is_read}
                                    onOpen={() => handleNotificationClick(item)}
                                />
                            ))}
                        </div>
                        <DropdownMenuSeparator className="m-0" />
                        <DropdownMenuItem asChild className="cursor-pointer justify-center py-3 font-medium">
                            <Link href="/dashboard/notifications">View all notifications</Link>
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>

                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="relative h-10 w-10 rounded-2xl border border-transparent text-muted-foreground transition-all hover:border-border hover:bg-muted/70 hover:text-foreground">
                            <UserCircle className="h-7 w-7 text-foreground" />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent className="w-56 rounded-2xl border-border/70 shadow-xl" align="end">
                        <DropdownMenuLabel className="font-normal">
                            <div className="flex flex-col space-y-1">
                                <p className="text-sm font-medium leading-none">{user?.name}</p>
                                <p className="text-xs leading-none text-muted-foreground">{user?.email}</p>
                            </div>
                        </DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem>Profile Settings</DropdownMenuItem>
                        <DropdownMenuItem>Preferences</DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem className="cursor-pointer text-red-600" onClick={handleLogout}>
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
    onOpen,
}: {
    item: NotificationItem;
    isRead: boolean;
    onOpen: () => void;
}) {
    const content = formatNotificationMessage(item);

    return (
        <button
            type="button"
            onClick={onOpen}
            className={`w-full border-b px-4 py-3 text-left transition-colors ${isRead ? 'bg-transparent hover:bg-muted/35' : 'bg-primary/5 hover:bg-primary/10'}`}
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

