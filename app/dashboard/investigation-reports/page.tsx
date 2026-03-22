'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { ColumnDef, PaginationState } from '@tanstack/react-table';
import { ClipboardList, Eye, PlusCircle } from 'lucide-react';

import { investigationReportService } from '@/services/investigation-report-service';
import type { InvestigationReport, InvestigationReportFilters, ReportStatus } from '@/types/investigation-report';
import { useAuthStore } from '@/store/auth-store';

import { DataTable } from '@/components/tables/data-table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { caseService } from '@/services/case-service';
import { CaseItem } from '@/types/case';

const EMPTY: InvestigationReport[] = [];

function StatusBadge({ status }: { status: ReportStatus }) {
    if (status === 'SUBMITTED') {
        return (
            <Badge className="bg-green-600 text-white hover:bg-green-700">
                Submitted
            </Badge>
        );
    }
    return (
        <Badge variant="secondary">Draft</Badge>
    );
}

export default function InvestigationReportsPage() {
    const searchParams = useSearchParams();
    const initialCaseId = searchParams.get('case_id') || '';

    const { user, hasPermission, hasRole } = useAuthStore();
    const isInvestigator = hasRole('INVESTIGATOR');
    const canCreate = hasPermission('investigation.create');

    const [filters, setFilters] = useState<InvestigationReportFilters>({
        page: 1,
        limit: 10,
        case_id: initialCaseId || undefined,
        investigator_id: isInvestigator ? user?.id : undefined,
    });
    const [caseIdInput, setCaseIdInput] = useState(initialCaseId);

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
        queryKey: ['investigation-reports', filters],
        queryFn: () => investigationReportService.getReports(filters),
    });

    const { data: readyCasesRes, isLoading: isReadyLoading } = useQuery({
        queryKey: ['ready-for-report-cases', user?.id],
        queryFn: () => caseService.getCases({
            status: 'INVESTIGATION',
            investigator_id: user?.id,
            ready_for_report: true,
            limit: 100,
        }),
        enabled: !!user?.id,
    });

    const readyCases = readyCasesRes?.data ?? [];

    const reports = data?.data ?? EMPTY;
    const pagination = data?.pagination;

    const handlePaginationChange = (
        updater: PaginationState | ((prev: PaginationState) => PaginationState),
    ) => {
        const next =
            typeof updater === 'function'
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

    const handleCaseIdSearch = () => {
        setFilters((prev) => ({
            ...prev,
            case_id: caseIdInput.trim() || undefined,
            page: 1,
        }));
    };

    const handleStatusChange = (value: string) => {
        setFilters((prev) => ({
            ...prev,
            status: value === 'all' ? undefined : (value as ReportStatus),
            page: 1,
        }));
    };

    const handleReset = () => {
        setCaseIdInput('');
        setFilters({
            page: 1,
            limit: 10,
            investigator_id: isInvestigator ? user?.id : undefined,
        });
    };

    const columns: ColumnDef<InvestigationReport>[] = [
        {
            accessorKey: 'case_number',
            header: 'Case Number',
            cell: ({ row }) => (
                <span className="font-mono text-sm font-medium">
                    {row.original.case_number ?? 'N/A'}
                </span>
            ),
        },
        {
            accessorKey: 'investigator_name',
            header: 'Investigator',
            cell: ({ row }) => (
                <span>{row.original.investigator_name ?? '�'}</span>
            ),
        },
        {
            accessorKey: 'status',
            header: 'Status',
            cell: ({ row }) => <StatusBadge status={row.original.status} />,
        },
        {
            accessorKey: 'customer_contactable',
            header: 'Customer Contactable',
            cell: ({ row }) => {
                const val = row.original.customer_contactable;
                if (val === null || val === undefined) return <span className="text-muted-foreground">�</span>;
                return val ? (
                    <Badge variant="outline" className="text-green-700 border-green-400">Yes</Badge>
                ) : (
                    <Badge variant="outline" className="text-red-600 border-red-400">No</Badge>
                );
            },
        },
        {
            accessorKey: 'home_visit_result',
            header: 'Home Visit Result',
            cell: ({ row }) => (
                <span className="text-sm">{row.original.home_visit_result ?? '�'}</span>
            ),
        },
        {
            accessorKey: 'overall_result',
            header: 'Overall Result',
            cell: ({ row }) => (
                <span className="text-sm">{row.original.overall_result ?? '�'}</span>
            ),
        },
        {
            accessorKey: 'submitted_at',
            header: 'Submitted At',
            cell: ({ row }) => {
                const val = row.original.submitted_at;
                if (!val) return <span className="text-muted-foreground">Not submitted</span>;
                return (
                    <span className="text-sm">
                        {new Date(val).toLocaleDateString('id-ID', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                        })}
                    </span>
                );
            },
        },
        {
            accessorKey: 'created_at',
            header: 'Created At',
            cell: ({ row }) => (
                <span className="text-sm text-muted-foreground">
                    {new Date(row.original.created_at).toLocaleDateString('id-ID', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                    })}
                </span>
            ),
        },
        {
            id: 'actions',
            header: 'Actions',
            enableSorting: false,
            cell: ({ row }) => (
                <Link href={`/dashboard/investigation-reports/${row.original.id}`}>
                    <Button variant="outline" size="sm" className="gap-1">
                        <Eye className="h-3.5 w-3.5" />
                        View
                    </Button>
                </Link>
            ),
        },
    ];

    const readyCasesColumns: ColumnDef<CaseItem>[] = [
        {
            accessorKey: 'case_number',
            header: 'Case Number',
            cell: ({ row }) => (
                <span className="font-mono text-sm font-medium">
                    {row.original.case_number ?? 'N/A'}
                </span>
            ),
        },
        {
            accessorKey: 'created_at',
            header: 'Assigned Date',
            cell: ({ row }) => (
                <span className="text-sm">
                    {new Date(row.original.created_at).toLocaleDateString('id-ID', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                    })}
                </span>
            ),
        },
        {
            accessorKey: 'status',
            header: 'Case Status',
            cell: ({ row }) => (
                <Badge variant="outline">{row.original.status}</Badge>
            ),
        },
        {
            id: 'actions',
            header: 'Actions',
            cell: ({ row }) => (
                <Link href={`/dashboard/investigation-reports/create?case_id=${row.original.id}`}>
                    <Button variant="default" size="sm" className="gap-1">
                        <PlusCircle className="h-3.5 w-3.5" />
                        Create Report
                    </Button>
                </Link>
            ),
        },
    ];

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Investigation Reports</h1>
                    <p className="text-muted-foreground mt-1">
                        Manage and track investigation reports for assigned cases
                    </p>
                </div>
                {canCreate && (
                    <Link href="/dashboard/investigation-reports/create">
                        <Button className="gap-2">
                            <PlusCircle className="h-4 w-4" />
                            New Report
                        </Button>
                    </Link>
                )}
            </div>

            <div className="flex gap-3 flex-wrap">
                <Badge variant="outline" className="text-sm px-3 py-1">
                    Total: {pagination?.total ?? 0}
                </Badge>
                <Badge variant="secondary" className="text-sm px-3 py-1">
                    Draft: {reports.filter((r) => r.status === 'DRAFT').length}
                </Badge>
                <Badge className="text-sm px-3 py-1 bg-green-600 hover:bg-green-700">
                    Submitted: {reports.filter((r) => r.status === 'SUBMITTED').length}
                </Badge>
            </div>

            <Tabs defaultValue="reports" className="w-full">
                <TabsList className="grid w-full grid-cols-2 max-w-[400px]">
                    <TabsTrigger value="reports">Report List</TabsTrigger>
                    <TabsTrigger value="ready">Ready for Report</TabsTrigger>
                </TabsList>

                <TabsContent value="reports" className="space-y-6 pt-4">
                    <Card>
                        <CardHeader>
                            <CardTitle>Filters</CardTitle>
                            <CardDescription>Filter reports by case ID or status</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-4">
                                <div className="flex gap-2 sm:col-span-2">
                                    <Input
                                        placeholder="Filter by Case ID (UUID)..."
                                        value={caseIdInput}
                                        onChange={(e) => setCaseIdInput(e.target.value)}
                                        onKeyDown={(e) => e.key === 'Enter' && handleCaseIdSearch()}
                                        className="flex-1"
                                    />
                                    <Button variant="secondary" onClick={handleCaseIdSearch}>
                                        Search
                                    </Button>
                                </div>

                                <Select
                                    value={filters.status ?? 'all'}
                                    onValueChange={handleStatusChange}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="All Statuses" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">All Statuses</SelectItem>
                                        <SelectItem value="DRAFT">Draft</SelectItem>
                                        <SelectItem value="SUBMITTED">Submitted</SelectItem>
                                    </SelectContent>
                                </Select>

                                <Button variant="outline" onClick={handleReset}>
                                    Reset Filters
                                </Button>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>Report List</CardTitle>
                            <CardDescription>
                                All investigation reports across cases
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            {isLoading && (
                                <div className="flex items-center justify-center py-12">
                                    <div className="h-8 w-8 animate-spin rounded-full border-4 border-muted border-t-primary" />
                                </div>
                            )}

                            {error && (
                                <div className="py-8 text-center text-destructive">
                                    Failed to load investigation reports. Please try again.
                                </div>
                            )}

                            {!isLoading && !error && reports.length === 0 && (
                                <div className="flex flex-col items-center justify-center py-12 gap-3">
                                    <ClipboardList className="h-12 w-12 text-muted-foreground" />
                                    <p className="text-muted-foreground font-medium">No investigation reports found</p>
                                    {canCreate && (
                                        <Link href="/dashboard/investigation-reports/create">
                                            <Button variant="outline" size="sm" className="gap-2 mt-1">
                                                <PlusCircle className="h-4 w-4" />
                                                Create First Report
                                            </Button>
                                        </Link>
                                    )}
                                </div>
                            )}

                            {!isLoading && !error && reports.length > 0 && (
                                <DataTable
                                    columns={columns}
                                    data={reports}
                                    searchPlaceholder="Search by case number or investigator..."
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
                </TabsContent>

                <TabsContent value="ready" className="pt-4">
                    <Card>
                        <CardHeader>
                            <CardTitle>Ready to Report</CardTitle>
                            <CardDescription>
                                Cases with completed visit plans that require an investigation report.
                                Selecting "Create Report" will automatically fill the Case ID.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            {isReadyLoading && (
                                <div className="flex items-center justify-center py-12">
                                    <div className="h-8 w-8 animate-spin rounded-full border-4 border-muted border-t-primary" />
                                </div>
                            )}

                            {!isReadyLoading && readyCases.length === 0 && (
                                <div className="flex flex-col items-center justify-center py-12 gap-3 text-center">
                                    <PlusCircle className="h-12 w-12 text-muted-foreground" />
                                    <p className="text-muted-foreground font-medium">No cases ready for report</p>
                                    <p className="text-sm text-muted-foreground max-w-xs">
                                        Cases will appear here only if they are in <strong>INVESTIGATION</strong> status and have a <strong>COMPLETED</strong> visit plan.
                                    </p>
                                </div>
                            )}

                            {!isReadyLoading && readyCases.length > 0 && (
                                <DataTable
                                    columns={readyCasesColumns}
                                    data={readyCases}
                                    searchPlaceholder="Search cases..."
                                />
                            )}
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>
        </div>
    );
}
