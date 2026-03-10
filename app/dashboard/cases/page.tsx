'use client';

import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ColumnDef, PaginationState } from '@tanstack/react-table';
import { ArrowRight, Filter } from 'lucide-react';
import Link from 'next/link';

import { caseService, CaseFilters } from '@/services/case-service';
import { userService } from '@/services/user-service';
import type { CaseItem, CaseStatus } from '@/types/case';
import { useAuthStore } from '@/store/auth-store';

import { DataTable } from '@/components/tables/data-table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

const STATUS_OPTIONS: Array<{ value: CaseStatus; label: string }> = [
    { value: 'NEW', label: 'New' },
    { value: 'INVESTIGATION', label: 'Investigation' },
    { value: 'ON_LEAD_REVIEW', label: 'On Lead Review' },
    { value: 'RETURNED_TO_INVESTIGATOR', label: 'Returned' },
    { value: 'ON_AF_REVIEW', label: 'On AF Review' },
    { value: 'CLOSED', label: 'Closed' },
];

type ActionConfig = {
    label: string;
    href: string;
    enabled: boolean;
    reason: string;
};

function getActionConfig(
    caseItem: CaseItem,
    permissions: {
        canVisitPlan: boolean;
        canCreateReport: boolean;
        canReadReport: boolean;
        canReadCase: boolean;
    }
): ActionConfig {
    if (caseItem.status === 'NEW') {
        const enabled = permissions.canVisitPlan;
        return {
            label: 'Create Plan Visit',
            href: `/dashboard/visit-plans?case_id=${caseItem.id}&open_create=1&readonly_case=1`,
            enabled,
            reason: enabled
                ? 'Case masih NEW. Buat Visit Plan sebagai langkah pertama investigasi.'
                : 'Kamu belum punya permission untuk membuat atau mengubah Visit Plan.',
        };
    }

    if (caseItem.status === 'INVESTIGATION') {
        if (caseItem.has_completed_visit) {
            if (caseItem.report_status === 'DRAFT' && caseItem.report_id) {
                const enabled = permissions.canReadReport;
                return {
                    label: 'Continue Report',
                    href: `/dashboard/investigation-reports/${caseItem.report_id}`,
                    enabled,
                    reason: enabled
                        ? 'Visit sudah selesai dan report masih DRAFT. Lanjutkan pengisian report.'
                        : 'Kamu belum punya permission untuk membaca Investigation Report.',
                };
            }

            if (caseItem.report_status === 'SUBMITTED' && caseItem.report_id) {
                const enabled = permissions.canReadReport;
                return {
                    label: 'View Report',
                    href: `/dashboard/investigation-reports/${caseItem.report_id}`,
                    enabled,
                    reason: enabled
                        ? 'Report sudah SUBMITTED. Kamu bisa melihat detail report.'
                        : 'Kamu belum punya permission untuk membaca Investigation Report.',
                };
            }

            const enabled = permissions.canCreateReport;
            return {
                label: 'Create Report',
                href: `/dashboard/investigation-reports/create?case_id=${caseItem.id}`,
                enabled,
                reason: enabled
                    ? 'Visit sudah COMPLETED. Lanjutkan dengan membuat Investigation Report.'
                    : 'Kamu belum punya permission untuk membuat Investigation Report.',
            };
        }

        const enabled = permissions.canVisitPlan;
        return {
            label: 'Update Plan Visit',
            href: `/dashboard/visit-plans?case_id=${caseItem.id}&open_create=1&readonly_case=1`,
            enabled,
            reason: enabled
                ? 'Case masih INVESTIGATION dan visit belum selesai. Update/lanjutkan Visit Plan dulu.'
                : 'Kamu belum punya permission untuk membuat atau mengubah Visit Plan.',
        };
    }

    const enabled = permissions.canReadCase;
    return {
        label: 'View Detail',
        href: `/dashboard/cases/${caseItem.id}`,
        enabled,
        reason: enabled
            ? 'Case bukan di fase action investigasi. Lihat detail case untuk informasi lanjutan.'
            : 'Kamu belum punya permission untuk membaca detail case.',
    };
}

export default function CasesPage() {
    const { user, hasRole, hasPermission } = useAuthStore();
    const isInvestigator = hasRole('INVESTIGATOR');
    const permissions = {
        canVisitPlan: hasPermission('visit.create') || hasPermission('visit.update'),
        canCreateReport: hasPermission('investigation.create'),
        canReadReport: hasPermission('investigation.read'),
        canReadCase: hasPermission('case.read'),
    };

    const [filters, setFilters] = useState<CaseFilters>({
        page: 1,
        limit: 10,
        investigator_id: isInvestigator ? user?.id : undefined,
    });

    useEffect(() => {
        if (!isInvestigator) {
            return;
        }

        setFilters((prev) => ({
            ...prev,
            investigator_id: user?.id,
            page: 1,
        }));
    }, [isInvestigator, user?.id]);

    const { data, isLoading, error } = useQuery({
        queryKey: ['cases', filters],
        queryFn: () => caseService.getCases(filters),
    });

    const { data: investigatorUsers } = useQuery({
        queryKey: ['investigator-users'],
        queryFn: async () => {
            const response = await userService.getUsers({ page: 1, limit: 500 });
            return response.data.filter((item) => item.roles?.includes('INVESTIGATOR'));
        },
        enabled: !isInvestigator,
    });

    const cases = data?.data ?? [];
    const pagination = data?.pagination;

    const columns: ColumnDef<CaseItem>[] = useMemo(
        () => [
            {
                accessorKey: 'case_number',
                header: 'Case Number',
                cell: ({ row }) => (
                    <span className="font-mono text-sm">
                        {row.original.case_number || 'UNASSIGNED'}
                    </span>
                ),
            },
            {
                accessorKey: 'status',
                header: 'Status',
                cell: ({ row }) => <StatusBadge status={row.original.status} />,
            },
            {
                id: 'visit_status',
                header: 'Visit',
                cell: ({ row }) => {
                    const status = row.original.latest_visit_status;
                    if (!status) {
                        return <Badge variant="outline">No Plan</Badge>;
                    }
                    return <Badge variant={status === 'COMPLETED' ? 'secondary' : 'outline'}>{status.replace('_', ' ')}</Badge>;
                },
            },
            {
                id: 'report_status',
                header: 'Report',
                cell: ({ row }) => {
                    if (!row.original.report_status) {
                        return <Badge variant="outline">Not Created</Badge>;
                    }
                    return <Badge variant={row.original.report_status === 'SUBMITTED' ? 'secondary' : 'default'}>{row.original.report_status}</Badge>;
                },
            },
            {
                id: 'investigator',
                header: 'Investigator',
                cell: ({ row }) => (
                    <div className="flex flex-col">
                        <span className="font-medium">
                            {row.original.investigator_name || 'Unassigned'}
                        </span>
                        <span className="text-xs text-muted-foreground">
                            {row.original.investigator_email || row.original.assigned_investigator || ''}
                        </span>
                    </div>
                ),
            },
            {
                accessorKey: 'created_at',
                header: 'Created At',
                cell: ({ row }) => new Date(row.original.created_at).toLocaleDateString(),
            },
            {
                id: 'actions',
                header: 'Actions',
                enableSorting: false,
                cell: ({ row }) => {
                    const action = getActionConfig(row.original, permissions);

                    return (
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <span className="inline-flex">
                                    {action.enabled ? (
                                        <Button variant="outline" size="sm" asChild>
                                            <Link href={action.href}>
                                                <ArrowRight className="h-4 w-4 mr-1" />
                                                {action.label}
                                            </Link>
                                        </Button>
                                    ) : (
                                        <Button variant="outline" size="sm" disabled>
                                            <ArrowRight className="h-4 w-4 mr-1" />
                                            {action.label}
                                        </Button>
                                    )}
                                </span>
                            </TooltipTrigger>
                            <TooltipContent>{action.reason}</TooltipContent>
                        </Tooltip>
                    );
                },
            },
        ],
        [permissions]
    );

    const handlePaginationChange = (updater: PaginationState | ((prev: PaginationState) => PaginationState)) => {
        const next = typeof updater === 'function'
            ? updater({
                pageIndex: (filters.page ?? 1) - 1,
                pageSize: filters.limit ?? 10,
            })
            : updater;
        setFilters((prev) => ({
            ...prev,
            page: next.pageIndex + 1,
            limit: next.pageSize,
        }));
    };

    const handleStatusChange = (value: string) => {
        setFilters((prev) => ({
            ...prev,
            status: value === 'all' ? undefined : (value as CaseStatus),
            page: 1,
        }));
    };

    const handleInvestigatorChange = (value: string) => {
        setFilters((prev) => ({
            ...prev,
            investigator_id: value === 'all' ? undefined : value,
            page: 1,
        }));
    };

    const handleResetFilters = () => {
        setFilters({
            page: 1,
            limit: 10,
            investigator_id: isInvestigator ? user?.id : undefined,
        });
    };

    return (
        <TooltipProvider>
            <div className="space-y-6">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Case Monitoring</h1>
                    <p className="text-muted-foreground mt-2">
                        Track all cases created from approved mappings.
                    </p>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Filters</CardTitle>
                        <CardDescription>
                            {isInvestigator ? 'Filter cases by status.' : 'Filter cases by status or investigator.'}
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className={`grid gap-4 ${isInvestigator ? 'md:grid-cols-2' : 'md:grid-cols-3'}`}>
                            <div>
                                <Select value={filters.status || 'all'} onValueChange={handleStatusChange}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="All Statuses" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">All Statuses</SelectItem>
                                        {STATUS_OPTIONS.map((option) => (
                                            <SelectItem key={option.value} value={option.value}>
                                                {option.label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            {!isInvestigator && (
                                <div>
                                    <Select value={filters.investigator_id || 'all'} onValueChange={handleInvestigatorChange}>
                                        <SelectTrigger>
                                            <SelectValue placeholder="All Investigators" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="all">All Investigators</SelectItem>
                                            {(investigatorUsers ?? []).map((investigator) => (
                                                <SelectItem key={investigator.id} value={investigator.id}>
                                                    {investigator.name}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            )}

                            <div className="flex items-end">
                                <Button
                                    variant="outline"
                                    className="w-full"
                                    onClick={handleResetFilters}
                                >
                                    Reset Filters
                                </Button>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Cases</CardTitle>
                        <CardDescription>All active and historical cases</CardDescription>
                    </CardHeader>
                    <CardContent>
                        {isLoading && (
                            <div className="flex items-center justify-center py-8 text-muted-foreground">
                                Loading cases...
                            </div>
                        )}

                        {error && (
                            <div className="text-destructive py-8 text-center">
                                Failed to load cases. Please try again.
                            </div>
                        )}

                        {!isLoading && !error && cases.length === 0 && (
                            <div className="flex flex-col items-center justify-center py-8">
                                <Filter className="h-12 w-12 text-muted-foreground mb-4" />
                                <p className="text-muted-foreground">No cases found</p>
                            </div>
                        )}

                        {!isLoading && !error && cases.length > 0 && (
                            <DataTable
                                columns={columns}
                                data={cases}
                                searchPlaceholder="Search case number..."
                                pagination={{
                                    pageIndex: (filters.page ?? 1) - 1,
                                    pageSize: filters.limit ?? 10,
                                }}
                                onPaginationChange={handlePaginationChange}
                                pageCount={pagination?.total_pages}
                                manualPagination
                                totalRows={pagination?.total}
                            />
                        )}
                    </CardContent>
                </Card>
            </div>
        </TooltipProvider>
    );
}

function StatusBadge({ status }: { status: CaseStatus }) {
    const variants: Record<CaseStatus, 'default' | 'secondary' | 'destructive' | 'outline'> = {
        NEW: 'default',
        INVESTIGATION: 'secondary',
        ON_LEAD_REVIEW: 'outline',
        RETURNED_TO_INVESTIGATOR: 'destructive',
        ON_AF_REVIEW: 'outline',
        CLOSED: 'secondary',
    };

    const labels: Record<CaseStatus, string> = {
        NEW: 'New',
        INVESTIGATION: 'Investigation',
        ON_LEAD_REVIEW: 'Lead Review',
        RETURNED_TO_INVESTIGATOR: 'Returned',
        ON_AF_REVIEW: 'AF Review',
        CLOSED: 'Closed',
    };

    return <Badge variant={variants[status]}>{labels[status]}</Badge>;
}
