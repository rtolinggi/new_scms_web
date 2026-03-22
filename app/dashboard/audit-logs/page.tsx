'use client';

import { useQuery } from '@tanstack/react-query';
import { auditService } from '@/services/audit-service';
import { AuditLog } from '@/types/audit';
import { DataTable } from '@/components/tables/data-table';
import { ColumnDef } from '@tanstack/react-table';
import { Activity, Clock } from 'lucide-react';
import { format } from 'date-fns';

export default function AuditLogsPage() {
    const { data, isLoading, isError } = useQuery({
        queryKey: ['audit-logs'],
        queryFn: () => auditService.getAuditLogs({ page: 1, limit: 100 }),
    });

    const columns: ColumnDef<AuditLog>[] = [
        {
            accessorKey: 'created_at',
            header: 'Timestamp',
            cell: ({ row }) => {
                const dateRaw = row.getValue('created_at') as string;
                if (!dateRaw) return <span>-</span>;
                return (
                    <div className="flex items-start gap-2 text-sm">
                        <Clock className="mr-2 h-3 w-3 text-muted-foreground" />
                        <span>{format(new Date(dateRaw), 'MMM d, yyyy HH:mm:ss')}</span>
                    </div>
                );
            }
        },
        {
            accessorKey: 'user',
            header: 'Actor',
            cell: ({ row }) => {
                const user = row.original.user;
                if (user) {
                    return (
                        <div className="flex flex-col">
                            <span className="font-medium text-sm">{user.name}</span>
                            <span className="text-xs text-muted-foreground">{user.email}</span>
                        </div>
                    );
                }
                return <span className="font-mono text-xs">{row.original.user_id}</span>;
            }
        },
        {
            accessorKey: 'action',
            header: 'Activity Action',
            cell: ({ row }) => {
                const action = row.getValue('action') as string;
                let colorClass = 'bg-secondary text-secondary-foreground';

                if (action.includes('CREATE') || action.includes('LOGIN')) colorClass = 'bg-emerald-500/10 text-emerald-600';
                if (action.includes('UPDATE')) colorClass = 'bg-blue-500/10 text-blue-600';
                if (action.includes('DELETE') || action.includes('FAIL')) colorClass = 'bg-destructive/10 text-destructive';

                return (
                    <span className={`px-2 py-1 rounded text-xs font-semibold ${colorClass}`}>
                        {action}
                    </span>
                );
            }
        },
        {
            accessorKey: 'entity_type',
            header: 'Target Module',
            cell: ({ row }) => <span className="capitalize">{row.getValue('entity_type')}</span>
        },
        {
            accessorKey: 'ip_address',
            header: 'IP / Location',
            cell: ({ row }) => (
                <span className="font-mono text-xs text-muted-foreground">
                    {row.getValue('ip_address') || 'Unknown IP'}
                </span>
            )
        },
    ];

    if (isError) {
        return (
            <div className="p-6 text-center text-destructive bg-destructive/10 rounded-md border border-destructive/20 m-6">
                Failed to load audit logs. Please check your connection or permissions.
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight mb-1 flex items-center">
                        <Activity className="mr-2 h-6 w-6 text-primary" />
                        System Audit Logs
                    </h2>
                    <p className="text-muted-foreground mt-1">
                        Track User Activities, Security Events, and Access Trails.
                    </p>
                </div>
            </div>

            <div className="bg-card rounded-md border shadow-sm p-4">
                {isLoading ? (
                    <div className="flex justify-center items-center h-32">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                    </div>
                ) : (
                    <DataTable
                        columns={columns}
                        data={data?.data || []}
                    />
                )}
            </div>
        </div>
    );
}

