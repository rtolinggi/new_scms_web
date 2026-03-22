'use client';

import { ReactNode, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ColumnDef, PaginationState } from '@tanstack/react-table';
import {
    CheckCircle,
    XCircle,
    Eye,
    Filter,
    Clock,
    AlertCircle,
    FileText,
    TrendingUp,
    UserCircle,
} from 'lucide-react';

import { caseMappingService } from '@/services/case-mapping-service';
import { userService } from '@/services/user-service';
import type { CaseMapping, MappingItemEnriched, MappingStatus } from '@/types/case-mapping';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { DataTable } from '@/components/tables/data-table';

export default function CaseMappingStatusPage() {
    const [filters, setFilters] = useState<{
        page: number;
        limit: number;
        status?: MappingStatus;
    }>({
        page: 1,
        limit: 10,
        status: undefined,
    });
    const [selectedMapping, setSelectedMapping] = useState<CaseMapping | null>(null);
    const [isDetailOpen, setIsDetailOpen] = useState(false);
    const [activeTab, setActiveTab] = useState<'all' | 'PENDING' | 'APPROVED' | 'REJECTED'>('all');

    const { data: investigatorData } = useQuery({
        queryKey: ['investigator', selectedMapping?.investigator_id],
        queryFn: async () => {
            if (!selectedMapping?.investigator_id) return null;
            try {
                const response = await userService.getUserById(selectedMapping.investigator_id);
                return response.data;
            } catch {
                return null;
            }
        },
        enabled: !!selectedMapping?.investigator_id && isDetailOpen,
        staleTime: 5 * 60 * 1000,
    });

    const { data: reviewerData } = useQuery({
        queryKey: ['reviewer', selectedMapping?.reviewed_by],
        queryFn: async () => {
            if (!selectedMapping?.reviewed_by) return null;
            try {
                const response = await userService.getUserById(selectedMapping.reviewed_by);
                return response.data;
            } catch {
                return null;
            }
        },
        enabled: !!selectedMapping?.reviewed_by && isDetailOpen,
        staleTime: 5 * 60 * 1000,
    });

    const { data: mappingItemsData, isLoading: isMappingItemsLoading } = useQuery({
        queryKey: ['my-mapping-items-enriched', selectedMapping?.id],
        queryFn: async () => {
            if (!selectedMapping?.id) return { data: [] as MappingItemEnriched[] };
            return caseMappingService.getMappingItemsEnriched(selectedMapping.id);
        },
        enabled: !!selectedMapping?.id && isDetailOpen,
        staleTime: 60 * 1000,
    });

    const { data, isLoading, error } = useQuery({
        queryKey: ['my-mappings', filters],
        queryFn: () => caseMappingService.getMyMappings(filters),
    });

    const handleViewDetail = async (mappingId: string) => {
        try {
            const response = await caseMappingService.getMappingDetail(mappingId);
            if (response.success) {
                setSelectedMapping(response.data);
                setIsDetailOpen(true);
            } else {
                toast.error('Failed to load mapping details');
            }
        } catch {
            toast.error('Failed to load mapping details');
        }
    };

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

    const handleTabChange = (value: 'all' | 'PENDING' | 'APPROVED' | 'REJECTED') => {
        setActiveTab(value);
        setFilters((prev) => ({
            ...prev,
            status: value === 'all' ? undefined : value,
            page: 1,
        }));
    };

    const mappings = data?.data || [];
    const pagination = data?.pagination;
    const mappingItems = mappingItemsData?.data ?? [];

    const statusCounts = {
        PENDING: mappings.filter((m) => m.status === 'PENDING').length,
        APPROVED: mappings.filter((m) => m.status === 'APPROVED').length,
        REJECTED: mappings.filter((m) => m.status === 'REJECTED').length,
    };

    const totalMappings = mappings.length;
    const approvalRate = totalMappings > 0
        ? Math.round((statusCounts.APPROVED / totalMappings) * 100)
        : 0;

    const columns: ColumnDef<CaseMapping>[] = [
        {
            accessorKey: 'id',
            header: 'Mapping ID',
            cell: ({ row }) => <span className="font-mono text-sm">{row.original.id.slice(0, 8)}...</span>,
        },
        {
            accessorKey: 'submitted_at',
            header: 'Submitted At',
            cell: ({ row }) =>
                row.original.submitted_at
                    ? new Date(row.original.submitted_at).toLocaleDateString()
                    : 'N/A',
        },
        {
            accessorKey: 'status',
            header: 'Status',
            cell: ({ row }) => <StatusBadge status={row.original.status} />,
        },
        {
            id: 'items_count',
            header: 'Tasks Count',
            cell: ({ row }) => (
                <Badge variant="outline">
                    {row.original.items_count || 0} tasks
                </Badge>
            ),
        },
        {
            id: 'cases_created',
            header: 'Cases Created',
            cell: ({ row }) => (
                <Badge variant="secondary">
                    {row.original.items?.filter((item) => item.created_case_id).length || 0} cases
                </Badge>
            ),
        },
        {
            accessorKey: 'reviewed_at',
            header: 'Reviewed At',
            cell: ({ row }) =>
                row.original.reviewed_at
                    ? new Date(row.original.reviewed_at).toLocaleDateString()
                    : '-',
        },
        {
            id: 'actions',
            header: 'Actions',
            enableSorting: false,
            cell: ({ row }) => (
                <Button variant="outline" size="sm" onClick={() => handleViewDetail(row.original.id)}>
                    <Eye className="h-4 w-4 mr-1" />
                    View
                </Button>
            ),
        },
    ];

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-bold tracking-tight">Task Status</h1>
                <p className="text-muted-foreground mt-2">
                    Track the status of your task mapping submissions
                </p>
            </div>

            <div className="grid gap-4 md:grid-cols-4">
                <SummaryCard title="Total Submissions" value={totalMappings} caption="Total mappings submitted" icon={<FileText className="h-4 w-4 text-muted-foreground" />} />
                <SummaryCard title="Pending" value={statusCounts.PENDING} caption="Awaiting approval" icon={<Clock className="h-4 w-4 text-muted-foreground" />} />
                <SummaryCard title="Approved" value={statusCounts.APPROVED} caption="Cases created" icon={<CheckCircle className="h-4 w-4 text-muted-foreground" />} />
                <SummaryCard title="Approval Rate" value={`${approvalRate}%`} caption="Success rate" icon={<TrendingUp className="h-4 w-4 text-muted-foreground" />} />
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Filter by Status</CardTitle>
                    <CardDescription>Quick filter your mapping submissions</CardDescription>
                </CardHeader>
                <CardContent>
                    <Tabs value={activeTab} onValueChange={(v) => handleTabChange(v as 'all' | 'PENDING' | 'APPROVED' | 'REJECTED')}>
                        <TabsList className="grid w-full grid-cols-4">
                            <TabsTrigger value="all">All</TabsTrigger>
                            <TabsTrigger value="PENDING">Pending</TabsTrigger>
                            <TabsTrigger value="APPROVED">Approved</TabsTrigger>
                            <TabsTrigger value="REJECTED">Rejected</TabsTrigger>
                        </TabsList>
                    </Tabs>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Mapping History</CardTitle>
                    <CardDescription>View all your case mapping submissions and their status</CardDescription>
                </CardHeader>
                <CardContent>
                    {isLoading && (
                        <div className="flex items-center justify-center py-8">
                            <div className="text-muted-foreground">Loading mappings...</div>
                        </div>
                    )}

                    {error && (
                        <div className="text-destructive py-8 text-center">
                            Failed to load mappings. Please try again.
                        </div>
                    )}

                    {!isLoading && !error && mappings.length === 0 && (
                        <div className="flex flex-col items-center justify-center py-8">
                            <Filter className="h-12 w-12 text-muted-foreground mb-4" />
                            <p className="text-muted-foreground">No mappings found</p>
                            <p className="text-sm text-muted-foreground mt-1">
                                {activeTab === 'all'
                                    ? 'Submit your first case mapping to get started'
                                    : `No ${activeTab.toLowerCase()} mappings`}
                            </p>
                        </div>
                    )}

                    {!isLoading && !error && mappings.length > 0 && (
                        <DataTable
                            columns={columns}
                            data={mappings}
                            searchPlaceholder="Search mapping ID or status..."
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

            <Dialog open={isDetailOpen} onOpenChange={setIsDetailOpen}>
                <DialogContent className="max-w-6xl max-h-[85vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>Mapping Details</DialogTitle>
                        <DialogDescription>
                            View details of your mapping submission
                        </DialogDescription>
                    </DialogHeader>

                    {selectedMapping && (
                        <div className="space-y-6">
                            <div className="grid gap-4 md:grid-cols-3 rounded-lg border bg-muted/20 p-4">
                                <InfoField label="Investigator" value={investigatorData?.name || selectedMapping.investigator_name || selectedMapping.investigator_id || 'You'} />
                                <div>
                                    <Label className="text-muted-foreground">Status</Label>
                                    <div className="mt-1">
                                        <StatusBadge status={selectedMapping.status} />
                                    </div>
                                </div>
                                <InfoField
                                    label="Submitted At"
                                    value={selectedMapping.submitted_at ? new Date(selectedMapping.submitted_at).toLocaleString() : 'N/A'}
                                />
                            </div>

                            <div className="rounded-lg border overflow-hidden">
                                <table className="w-full table-fixed text-sm">
                                    <thead className="sticky top-0 z-10 bg-muted/80 backdrop-blur text-left [&_th]:px-3 [&_th]:py-2">
                                        <tr>
                                            <th className="w-[19%]">User ID</th>
                                            <th className="w-[19%]">Listing ID</th>
                                            <th className="w-[20%]">Case Type</th>
                                            <th className="w-[20%]">Case Label</th>
                                            <th className="w-[22%]">Case Level</th>
                                        </tr>
                                    </thead>
                                    <tbody className="[&_tr]:border-t [&_tr:nth-child(even)]:bg-muted/20 [&_td]:px-3 [&_td]:py-2 [&_td]:align-top">
                                        {isMappingItemsLoading && (
                                            <tr>
                                                <td colSpan={5} className="text-center text-muted-foreground py-4">Loading mapping items...</td>
                                            </tr>
                                        )}
                                        {!isMappingItemsLoading && mappingItems.length === 0 && (
                                            <tr>
                                                <td colSpan={5} className="text-center text-muted-foreground py-4">No mapping items found.</td>
                                            </tr>
                                        )}
                                        {!isMappingItemsLoading && mappingItems.map((item) => (
                                            <tr key={item.id}>
                                                <td className="break-words">{item.user_id || '-'}</td>
                                                <td className="break-words">{item.listing_id || '-'}</td>
                                                <td className="break-words">{item.case_type || '-'}</td>
                                                <td className="break-words">{item.case_label || '-'}</td>
                                                <td className="break-words">{item.case_level || '-'}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            {selectedMapping.review_remark && (
                                <div className="rounded-lg border border-amber-200 bg-amber-50 dark:bg-amber-950/20 p-4">
                                    <div className="flex items-start gap-3">
                                        <AlertCircle className="h-5 w-5 text-amber-600 mt-0.5" />
                                        <div className="flex-1">
                                            <h4 className="text-sm font-semibold text-amber-800 dark:text-amber-400">
                                                Review Remark from Lead Security
                                            </h4>
                                            <p className="text-sm text-amber-700 dark:text-amber-500 mt-1">
                                                {selectedMapping.review_remark}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {selectedMapping.reviewed_at && (
                                <div className="grid gap-4 md:grid-cols-2">
                                    <InfoField label="Reviewed At" value={new Date(selectedMapping.reviewed_at).toLocaleString()} />
                                    <div>
                                        <Label className="text-muted-foreground">Reviewed By</Label>
                                        <div className="flex items-center gap-2 mt-1">
                                            <UserCircle className="h-4 w-4 text-muted-foreground" />
                                            <p className="font-medium">
                                                {reviewerData?.name || selectedMapping.reviewed_by_name || '-'}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            )}

                            <DialogFooter>
                                <Button
                                    variant="outline"
                                    onClick={() => setIsDetailOpen(false)}
                                >
                                    Close
                                </Button>
                            </DialogFooter>
                        </div>
                    )}
                </DialogContent>
            </Dialog>
        </div>
    );
}

function SummaryCard({
    title,
    value,
    caption,
    icon,
}: {
    title: string;
    value: string | number;
    caption: string;
    icon: ReactNode;
}) {
    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{title}</CardTitle>
                {icon}
            </CardHeader>
            <CardContent>
                <div className="text-2xl font-bold">{value}</div>
                <p className="text-xs text-muted-foreground">{caption}</p>
            </CardContent>
        </Card>
    );
}

function InfoField({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
    return (
        <div>
            <Label className="text-muted-foreground">{label}</Label>
            <p className={mono ? 'font-mono text-sm break-all' : ''}>{value}</p>
        </div>
    );
}

function StatusBadge({ status }: { status: MappingStatus }) {
    const variants: Record<MappingStatus, 'default' | 'secondary' | 'destructive' | 'outline'> = {
        PENDING: 'default',
        APPROVED: 'outline',
        REJECTED: 'destructive',
        CANCELLED: 'secondary',
    };

    const labels: Record<MappingStatus, string> = {
        PENDING: 'Pending',
        APPROVED: 'Approved',
        REJECTED: 'Rejected',
        CANCELLED: 'Cancelled',
    };

    const icons: Record<MappingStatus, ReactNode> = {
        PENDING: <Clock className="h-3 w-3 mr-1" />,
        APPROVED: <CheckCircle className="h-3 w-3 mr-1" />,
        REJECTED: <XCircle className="h-3 w-3 mr-1" />,
        CANCELLED: null,
    };

    return (
        <Badge variant={variants[status]} className="text-xs">
            {icons[status]}
            {labels[status]}
        </Badge>
    );
}
