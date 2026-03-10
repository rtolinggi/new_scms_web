'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { sessionService } from '@/services/session-service';
import { ActiveSession } from '@/types/auth';
import { DataTable } from '@/components/tables/data-table';
import { ColumnDef } from '@tanstack/react-table';
import { Button } from '@/components/ui/button';
import { Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useState } from 'react';
import { DeleteConfirmModal } from '@/components/modals/delete-confirm-modal';

export default function SessionsPage() {
    const queryClient = useQueryClient();
    const [sessionToRevoke, setSessionToRevoke] = useState<{ id: string } | null>(null);

    const { data, isLoading, isError } = useQuery({
        queryKey: ['sessions'],
        queryFn: () => sessionService.getSessions(),
    });

    const revokeMutation = useMutation({
        mutationFn: (id: string) => sessionService.revokeSession(id),
        onSuccess: () => {
            toast.success('Session revoked successfully');
            queryClient.invalidateQueries({ queryKey: ['sessions'] });
            setSessionToRevoke(null);
        },
        onError: () => {
            toast.error('Failed to revoke session');
            setSessionToRevoke(null);
        },
    });

    const columns: ColumnDef<ActiveSession>[] = [
        {
            accessorKey: 'id',
            header: 'Session ID',
            cell: ({ row }) => <span className="font-mono text-xs">{row.getValue('id')}</span>
        },
        {
            accessorKey: 'device_info',
            header: 'Device Info',
        },
        {
            accessorKey: 'ip_address',
            header: 'IP Address',
        },
        {
            accessorKey: 'created_at',
            header: 'Created At',
            cell: ({ row }) => new Date(row.getValue('created_at')).toLocaleString(),
        },
        {
            id: 'actions',
            header: 'Actions',
            cell: ({ row }) => {
                const session = row.original;
                return (
                    <Button
                        variant="ghost"
                        size="sm"
                        className="text-destructive hover:text-destructive hover:bg-destructive/10"
                        onClick={() => setSessionToRevoke({ id: session.id })}
                        disabled={revokeMutation.isPending}
                    >
                        <Trash2 className="h-4 w-4 mr-2" />
                        Revoke
                    </Button>
                );
            },
        },
    ];

    if (isError) {
        return (
            <div className="p-6 text-center text-destructive">
                Failed to load active sessions.
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight">Active Sessions</h2>
                    <p className="text-muted-foreground mt-1">
                        Monitor and manage active security sessions across the platform.
                    </p>
                </div>
            </div>

            {isLoading ? (
                <div className="flex items-center justify-center p-12">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                </div>
            ) : (
                <DataTable columns={columns} data={data?.data || []} />
            )}

            <DeleteConfirmModal
                isOpen={!!sessionToRevoke}
                onClose={() => setSessionToRevoke(null)}
                onConfirm={() => sessionToRevoke && revokeMutation.mutate(sessionToRevoke.id)}
                title="Revoke Session?"
                description="Are you sure you want to revoke this active session? The user will be logged out immediately."
                loading={revokeMutation.isPending}
            />
        </div>
    );
}
