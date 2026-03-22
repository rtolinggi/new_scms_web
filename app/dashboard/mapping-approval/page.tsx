'use client';

import { ReactNode, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ColumnDef, PaginationState } from '@tanstack/react-table';
import { toast } from 'sonner';
import {
    CheckCircle,
    XCircle,
    Eye,
    Filter,
    Clock,
    TrendingUp,
    FileText,
} from 'lucide-react';

import { caseMappingService } from '@/services/case-mapping-service';
import { userService } from '@/services/user-service';
import type { CaseMapping, CaseMappingFilters, MappingItemEnriched, MappingStatus } from '@/types/case-mapping';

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
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { DataTable } from '@/components/tables/data-table';

export default function MappingApprovalPage() {
    const queryClient = useQueryClient();
    const [filters, setFilters] = useState<CaseMappingFilters>({
        page: 1,
        limit: 10,
        status: 'PENDING',
    });
    const [selectedMapping, setSelectedMapping] = useState<CaseMapping | null>(null);
    const [isDetailOpen, setIsDetailOpen] = useState(false);
    const [isReviewDialogOpen, setIsReviewDialogOpen] = useState(false);
    const [isRejectDialogOpen, setIsRejectDialogOpen] = useState(false);
    const [rejectRemark, setRejectRemark] = useState('');
    const [activeTab, setActiveTab] = useState<'all' | 'PENDING' | 'APPROVED' | 'REJECTED'>('PENDING');

    const { data, isLoading, error } = useQuery({
        queryKey: ['case-mappings', filters],
        queryFn: () => caseMappingService.getMappings(filters),
    });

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
        enabled: !!selectedMapping?.investigator_id && (isDetailOpen || isReviewDialogOpen),
        staleTime: 5 * 60 * 1000,
    });


    const { data: reviewerData } = useQuery({
        queryKey: ['mapping-reviewer', selectedMapping?.reviewed_by],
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
        queryKey: ['mapping-items-enriched', selectedMapping?.id],
        queryFn: async () => {
            if (!selectedMapping?.id) return { data: [] as MappingItemEnriched[] };
            return caseMappingService.getMappingItemsEnriched(selectedMapping.id);
        },
        enabled: !!selectedMapping?.id && isDetailOpen,
        staleTime: 60 * 1000,
    });

    const approveMutation = useMutation({
        mutationFn: (id: string) => caseMappingService.approveMapping(id),
        onSuccess: (response) => {
            if (response.success) {
                toast.success('Mapping approved successfully.');
                queryClient.invalidateQueries({ queryKey: ['case-mappings'] });
                setIsDetailOpen(false);
            } else {
                toast.error(response.message || 'Failed to approve mapping');
            }
        },
        onError: (err: unknown) => {
            const message =
                (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
                'Failed to approve mapping';
            toast.error(message);
        },
    });

    const rejectMutation = useMutation({
        mutationFn: ({ id, remark }: { id: string; remark: string }) => caseMappingService.rejectMapping(id, { remark }),
        onSuccess: (response) => {
            if (response.success) {
                toast.success('Mapping rejected successfully.');
                queryClient.invalidateQueries({ queryKey: ['case-mappings'] });
                setIsRejectDialogOpen(false);
                setIsDetailOpen(false);
                setRejectRemark('');
            } else {
                toast.error(response.message || 'Failed to reject mapping');
            }
        },
        onError: (err: unknown) => {
            const message =
                (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
                'Failed to reject mapping';
            toast.error(message);
        },
    });

    const handleViewDetail = async (mappingId: string) => {
        try {
            const response = await caseMappingService.getMappingDetail(mappingId);
            if (response.success) {
                setSelectedMapping(response.data);
                setIsDetailOpen(true);
            }
        } catch {
            toast.error('Failed to load mapping details');
        }
    };

    const handleApprove = () => {
        if (selectedMapping) {
            approveMutation.mutate(selectedMapping.id);
        }
    };

    const handleReject = () => {
        if (!selectedMapping || !rejectRemark.trim()) {
            toast.error('Please provide a rejection reason');
            return;
        }
        rejectMutation.mutate({ id: selectedMapping.id, remark: rejectRemark });
    };

    const handleReviewClick = (mapping: CaseMapping) => {
        setSelectedMapping(mapping);
        setIsReviewDialogOpen(true);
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
            id: 'investigator',
            header: 'Investigator',
            cell: ({ row }) => <span className="font-medium">{row.original.investigator_name || row.original.investigator_id}</span>,
        },
        {
            accessorKey: 'status',
            header: 'Status',
            cell: ({ row }) => <StatusBadge status={row.original.status} />,
        },
        {
            accessorKey: 'submitted_at',
            header: 'Submitted At',
            cell: ({ row }) => row.original.submitted_at ? new Date(row.original.submitted_at).toLocaleDateString() : 'N/A',
        },
        {
            id: 'items_count',
            header: 'Items Count',
            cell: ({ row }) => <Badge variant="outline">{row.original.items_count || 0} items</Badge>,
        },
        {
            accessorKey: 'reviewed_at',
            header: 'Reviewed At',
            cell: ({ row }) => row.original.reviewed_at ? new Date(row.original.reviewed_at).toLocaleDateString() : '-',
        },
        {
            id: 'actions',
            header: 'Actions',
            enableSorting: false,
            cell: ({ row }) => (
                <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => handleViewDetail(row.original.id)}>
                        <Eye className="h-4 w-4 mr-1" />
                        View
                    </Button>
                    <Button
                        variant="default"
                        size="sm"
                        onClick={() => handleReviewClick(row.original)}
                        disabled={row.original.status !== 'PENDING'}
                    >
                        <CheckCircle className="h-4 w-4 mr-1" />
                        Review
                    </Button>
                </div>
            ),
        },
    ];

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-bold tracking-tight">Mapping Approval</h1>
                <p className="text-muted-foreground mt-2">
                    Review and approve case mappings submitted by investigators
                </p>
            </div>

            <div className="grid gap-4 md:grid-cols-4">
                <SummaryCard title="Total Mappings" value={totalMappings} caption="All submissions" icon={<FileText className="h-4 w-4 text-muted-foreground" />} />
                <SummaryCard title="Pending Review" value={statusCounts.PENDING} caption="Awaiting approval" icon={<Clock className="h-4 w-4 text-muted-foreground" />} />
                <SummaryCard title="Approved" value={statusCounts.APPROVED} caption="Cases created" icon={<CheckCircle className="h-4 w-4 text-muted-foreground" />} />
                <SummaryCard title="Approval Rate" value={`${approvalRate}%`} caption="Success rate" icon={<TrendingUp className="h-4 w-4 text-muted-foreground" />} />
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Filter by Status</CardTitle>
                    <CardDescription>Quick filter mapping requests</CardDescription>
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
                    <CardTitle>Mapping Requests</CardTitle>
                    <CardDescription>Review and take action on mapping requests</CardDescription>
                </CardHeader>
                <CardContent>
                    {isLoading && <CenteredText text="Loading mappings..." />}
                    {error && <CenteredText text="Failed to load mappings. Please try again." danger />}
                    {!isLoading && !error && mappings.length === 0 && (
                        <div className="flex flex-col items-center justify-center py-8">
                            <Filter className="h-12 w-12 text-muted-foreground mb-4" />
                            <p className="text-muted-foreground">No mappings found</p>
                        </div>
                    )}

                    {!isLoading && !error && mappings.length > 0 && (
                        <>
                            <DataTable
                                columns={columns}
                                data={mappings}
                                searchPlaceholder="Search mapping ID, investigator, or status..."
                                pagination={{
                                    pageIndex: (filters.page ?? 1) - 1,
                                    pageSize: filters.limit ?? 10,
                                }}
                                onPaginationChange={handlePaginationChange}
                                pageCount={pagination?.total_pages}
                                manualPagination
                                totalRows={pagination?.total}
                            />
                        </>
                    )}
                </CardContent>
            </Card>

            <Dialog open={isDetailOpen} onOpenChange={setIsDetailOpen}>
                <DialogContent className="max-w-6xl max-h-[85vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>Mapping Details</DialogTitle>
                        <DialogDescription>Review investigator info and mapped task items</DialogDescription>
                    </DialogHeader>
                    {selectedMapping && (
                        <div className="space-y-6">
                            <div className="grid gap-4 md:grid-cols-4 rounded-lg border bg-muted/20 p-4">
                                <InfoField
                                    label="Investigator"
                                    value={investigatorData?.name || selectedMapping.investigator_name || 'Investigator'}
                                />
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
                                <InfoField
                                    label="Reviewed By"
                                    value={reviewerData?.name || selectedMapping.reviewed_by_name || '-'}
                                />
                            </div>

                            <div className="rounded-lg border overflow-hidden">
                                <table className="w-full table-fixed text-sm">
                                    <thead className="sticky top-0 z-10 bg-muted/80 backdrop-blur text-left [&_th]:px-3 [&_th]:py-2">
                                        <tr>
                                            <th className="w-[18%]">User ID</th>
                                            <th className="w-[18%]">Listing ID</th>
                                            <th className="w-[21%]">Case Type</th>
                                            <th className="w-[21%]">Case Label</th>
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
                                <InfoField label="Review Remark" value={selectedMapping.review_remark} />
                            )}

                            {selectedMapping.status === 'PENDING' && (
                                <DialogFooter>
                                    <Button
                                        variant="outline"
                                        onClick={() => {
                                            setIsReviewDialogOpen(true);
                                            setIsDetailOpen(false);
                                        }}
                                    >
                                        <Eye className="h-4 w-4 mr-2" />
                                        Review Mapping
                                    </Button>
                                </DialogFooter>
                            )}
                        </div>
                    )}
                </DialogContent>
            </Dialog>

            <Dialog open={isReviewDialogOpen} onOpenChange={setIsReviewDialogOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Review Mapping</DialogTitle>
                        <DialogDescription>Choose an action for this mapping request</DialogDescription>
                    </DialogHeader>
                    <div className="py-4 grid gap-3 sm:grid-cols-2">
                        <Button
                            variant="outline"
                            className="h-auto flex-col items-start gap-2 p-4 border-green-200 hover:bg-green-50 dark:border-green-800 dark:hover:bg-green-950"
                            onClick={() => {
                                setIsReviewDialogOpen(false);
                                handleApprove();
                            }}
                            disabled={approveMutation.isPending}
                        >
                            <CheckCircle className="h-6 w-6 text-green-600" />
                            <div className="text-left">
                                <div className="font-semibold text-green-700 dark:text-green-400">Approve</div>
                                <div className="text-xs text-muted-foreground">Create case and mark as approved</div>
                            </div>
                        </Button>

                        <Button
                            variant="outline"
                            className="h-auto flex-col items-start gap-2 p-4 border-red-200 hover:bg-red-50 dark:border-red-800 dark:hover:bg-red-950"
                            onClick={() => {
                                setIsReviewDialogOpen(false);
                                setIsRejectDialogOpen(true);
                            }}
                            disabled={rejectMutation.isPending}
                        >
                            <XCircle className="h-6 w-6 text-red-600" />
                            <div className="text-left">
                                <div className="font-semibold text-red-700 dark:text-red-400">Reject</div>
                                <div className="text-xs text-muted-foreground">Return to investigator with remarks</div>
                            </div>
                        </Button>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setIsReviewDialogOpen(false)}>
                            Cancel
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <Dialog open={isRejectDialogOpen} onOpenChange={setIsRejectDialogOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Reject Mapping</DialogTitle>
                        <DialogDescription>Provide a reason for rejecting this mapping</DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                        <div className="space-y-2">
                            <Label htmlFor="remark">Rejection Reason</Label>
                            <Textarea
                                id="remark"
                                placeholder="Enter the reason for rejection..."
                                value={rejectRemark}
                                onChange={(e) => setRejectRemark(e.target.value)}
                                rows={4}
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button
                            variant="outline"
                            onClick={() => {
                                setIsRejectDialogOpen(false);
                                setRejectRemark('');
                            }}
                        >
                            Cancel
                        </Button>
                        <Button
                            variant="destructive"
                            onClick={handleReject}
                            disabled={rejectMutation.isPending || !rejectRemark.trim()}
                        >
                            {rejectMutation.isPending ? 'Rejecting...' : 'Reject Mapping'}
                        </Button>
                    </DialogFooter>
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

function CenteredText({ text, danger = false }: { text: string; danger?: boolean }) {
    return (
        <div className={danger ? 'text-destructive py-8 text-center' : 'flex items-center justify-center py-8'}>
            <div className="text-muted-foreground">{text}</div>
        </div>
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
        APPROVED: 'secondary',
        REJECTED: 'destructive',
        CANCELLED: 'outline',
    };

    const labels: Record<MappingStatus, string> = {
        PENDING: 'Pending',
        APPROVED: 'Approved',
        REJECTED: 'Rejected',
        CANCELLED: 'Cancelled',
    };

    return <Badge variant={variants[status]}>{labels[status]}</Badge>;
}
