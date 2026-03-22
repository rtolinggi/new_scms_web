'use client';

import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ColumnDef, PaginationState } from '@tanstack/react-table';
import { ArrowRight, Filter, Info } from 'lucide-react';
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
        canUpdateReport: boolean;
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
            href: `/dashboard/visit-plans?tab=visit-list&case_id=${caseItem.id}`,
            enabled,
            reason: enabled
                ? 'Case masih INVESTIGATION dan visit belum selesai. Lanjutkan dari Visit Plan List.'
                : 'Kamu belum punya permission untuk membuat atau mengubah Visit Plan.',
        };
    }

    if (caseItem.status === 'RETURNED_TO_INVESTIGATOR') {
        if (caseItem.report_id) {
            const enabled = permissions.canUpdateReport;
            return {
                label: 'Update Report',
                href: `/dashboard/investigation-reports/${caseItem.report_id}`,
                enabled,
                reason: enabled
                    ? 'Report dikembalikan oleh Lead Security. Perbaiki lalu submit ulang report.'
                    : 'Kamu belum punya permission untuk update Investigation Report.',
            };
        }

        const enabled = permissions.canReadCase;
        return {
            label: 'View Detail',
            href: `/dashboard/review-history/${caseItem.id}`,
            enabled,
            reason: enabled
                ? 'Case returned tetapi report tidak ditemukan. Cek detail case terlebih dahulu.'
                : 'Kamu belum punya permission untuk membaca detail case.',
        };
    }

    const enabled = permissions.canReadCase;
    return {
        label: 'View Detail',
        href: `/dashboard/review-history/${caseItem.id}`,
        enabled,
        reason: enabled
            ? 'Case bukan di fase action investigasi. Lihat detail case untuk informasi lanjutan.'
            : 'Kamu belum punya permission untuk membaca detail case.',
    };
}

export default function CasesPage() {
    const { user, hasRole, hasPermission } = useAuthStore();
    const isInvestigator = hasRole('INVESTIGATOR');
    const investigatorId = isInvestigator ? user?.id : undefined;

    const permissions = useMemo(
        () => ({
            canVisitPlan: hasPermission('visit.create') || hasPermission('visit.update'),
            canCreateReport: hasPermission('investigation.create'),
            canReadReport: hasPermission('investigation.read'),
            canUpdateReport: hasPermission('investigation.update'),
            canReadCase: hasPermission('case.read'),
        }),
        [hasPermission]
    );

    const [filters, setFilters] = useState<CaseFilters>({
        page: 1,
        limit: 10,
        investigator_id: investigatorId,
    });

    const resolvedFilters = useMemo<CaseFilters>(
        () => ({
            ...filters,
            investigator_id: isInvestigator ? investigatorId : filters.investigator_id,
        }),
        [filters, investigatorId, isInvestigator]
    );

    const { data, isLoading, error } = useQuery({
        queryKey: ['cases', resolvedFilters],
        queryFn: () => caseService.getCases(resolvedFilters),
        enabled: !isInvestigator || !!investigatorId,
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
                meta: { headerClassName: 'w-[160px]', cellClassName: 'w-[160px]' },
                cell: ({ row }) => (
                    <span className="font-mono text-sm">
                        {row.original.case_number || 'UNASSIGNED'}
                    </span>
                ),
            },
            {
                accessorKey: 'user_id',
                header: 'User ID',
                meta: { headerClassName: 'w-[150px]', cellClassName: 'w-[150px]' },
                cell: ({ row }) => (
                    <span className="block max-w-[120px] truncate font-mono text-xs" title={row.original.user_id || '-'}>
                        {row.original.user_id || '-'}
                    </span>
                ),
            },
            {
                accessorKey: 'status',
                header: 'Status',
                meta: { headerClassName: 'w-[140px]', cellClassName: 'w-[140px]' },
                cell: ({ row }) => {
                    const isReturned = row.original.status === 'RETURNED_TO_INVESTIGATOR';
                    const returnRemark = row.original.latest_return_remark?.trim() || 'No return note';

                    return (
                        <div className="flex items-center gap-2">
                            <StatusBadge status={row.original.status} />
                            {isReturned && (
                                <Tooltip>
                                    <TooltipTrigger asChild>
                                        <button
                                            type="button"
                                            className="inline-flex h-5 w-5 items-center justify-center rounded-full text-muted-foreground transition hover:text-foreground"
                                            aria-label="View return reason"
                                        >
                                            <Info className="h-4 w-4" />
                                        </button>
                                    </TooltipTrigger>
                                    <TooltipContent className="max-w-xs">{returnRemark}</TooltipContent>
                                </Tooltip>
                            )}
                        </div>
                    );
                },
            },
            {
                id: 'visit_status',
                header: 'Visit',
                meta: { headerClassName: 'w-[120px]', cellClassName: 'w-[120px]' },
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
                meta: { headerClassName: 'w-[130px]', cellClassName: 'w-[130px]' },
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
                meta: { headerClassName: 'w-[220px]', cellClassName: 'w-[220px]' },
                cell: ({ row }) => (
                    <div className="flex max-w-[200px] flex-col">
                        <span className="truncate font-medium" title={row.original.investigator_name || 'Unassigned'}>
                            {row.original.investigator_name || 'Unassigned'}
                        </span>
                        <span className="truncate text-xs text-muted-foreground" title={row.original.investigator_email || row.original.assigned_investigator || ''}>
                            {row.original.investigator_email || row.original.assigned_investigator || '-'}
                        </span>
                    </div>
                ),
            },
            {
                accessorKey: 'created_at',
                header: 'Created At',
                meta: { headerClassName: 'w-[130px]', cellClassName: 'w-[130px]' },
                cell: ({ row }) => new Date(row.original.created_at).toLocaleDateString(),
            },
            {
                id: 'actions',
                header: 'Actions',
                enableSorting: false,
                meta: { headerClassName: 'w-[200px]', cellClassName: 'w-[200px]' },
                cell: ({ row }) => {
                    const action = getActionConfig(row.original, permissions);

                    return (
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <span className="inline-flex">
                                    {action.enabled ? (
                                        <Button variant="outline" size="sm" className="rounded-2xl" asChild>
                                            <Link href={action.href}>
                                                <ArrowRight className="mr-1 h-4 w-4" />
                                                {action.label}
                                            </Link>
                                        </Button>
                                    ) : (
                                        <Button variant="outline" size="sm" className="rounded-2xl" disabled>
                                            <ArrowRight className="mr-1 h-4 w-4" />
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
                pageIndex: (resolvedFilters.page ?? 1) - 1,
                pageSize: resolvedFilters.limit ?? 10,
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
            investigator_id: investigatorId,
        });
    };

    return (
        <TooltipProvider>
            <div className="space-y-6">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Case Monitoring</h1>
                    <p className="mt-2 text-muted-foreground">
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
                                <Select value={resolvedFilters.status || 'all'} onValueChange={handleStatusChange}>
                                    <SelectTrigger className="rounded-2xl">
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
                                    <Select value={resolvedFilters.investigator_id || 'all'} onValueChange={handleInvestigatorChange}>
                                        <SelectTrigger className="rounded-2xl">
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
                                    className="w-full rounded-2xl"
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
                            <div className="py-8 text-center text-destructive">
                                Failed to load cases. Please try again.
                            </div>
                        )}

                        {!isLoading && !error && cases.length === 0 && (
                            <div className="flex flex-col items-center justify-center py-8">
                                <Filter className="mb-4 h-12 w-12 text-muted-foreground" />
                                <p className="text-muted-foreground">No cases found</p>
                            </div>
                        )}

                        {!isLoading && !error && cases.length > 0 && (
                            <DataTable
                                columns={columns}
                                data={cases}
                                searchPlaceholder="Search case number..."
                                pagination={{
                                    pageIndex: (resolvedFilters.page ?? 1) - 1,
                                    pageSize: resolvedFilters.limit ?? 10,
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


