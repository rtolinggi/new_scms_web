'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ColumnDef, PaginationState, RowSelectionState } from '@tanstack/react-table';
import { Calendar, MapPin } from 'lucide-react';
import { toast } from 'sonner';

import { caseService } from '@/services/case-service';
import { visitPlanService, VisitPlanFilters } from '@/services/visit-plan-service';
import type { CaseItem } from '@/types/case';
import type {
    BulkCreateVisitPlanResult,
    CreateVisitPlanRequest,
    VisitPlan,
    VisitStatus,
    VisitType,
} from '@/types/visit-plan';
import { useAuthStore } from '@/store/auth-store';

import { Checkbox } from '@/components/ui/checkbox';
import { DataTable } from '@/components/tables/data-table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';

const VISIT_TYPES: VisitType[] = ['HOME', 'WORK', 'SHOP', 'OTHER'];
const STATUS_OPTIONS: VisitStatus[] = ['PLANNED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'];
type VisitTab = 'without-plan' | 'visit-list';

type BulkFormState = {
    visit_type: VisitType;
    visit_date: string;
    address: string;
};

type SingleFormState = CreateVisitPlanRequest;

export default function VisitPlansPage() {
    const searchParams = useSearchParams();

    const initialTab = (searchParams.get('tab') === 'visit-list' ? 'visit-list' : 'without-plan') as VisitTab;
    const initialCaseId = searchParams.get('case_id') || '';
    const shouldOpenCreate = searchParams.get('open_create') === '1';
    const readonlyFromQuery = searchParams.get('readonly_case') === '1';

    return (
        <VisitPlansPageContent
            key={searchParams.toString()}
            initialTab={initialTab}
            initialCaseId={initialCaseId}
            shouldOpenCreate={shouldOpenCreate}
            readonlyFromQuery={readonlyFromQuery}
        />
    );
}

function VisitPlansPageContent({
    initialTab,
    initialCaseId,
    shouldOpenCreate,
    readonlyFromQuery,
}: {
    initialTab: VisitTab;
    initialCaseId: string;
    shouldOpenCreate: boolean;
    readonlyFromQuery: boolean;
}) {
    const queryClient = useQueryClient();
    const router = useRouter();
    const pathname = usePathname();
    const { hasPermission, hasRole, user } = useAuthStore();
    const isInvestigator = hasRole('INVESTIGATOR');
    const investigatorId = isInvestigator ? user?.id : undefined;

    const canCreateVisit = hasPermission('visit.create');
    const canUpdateVisit = hasPermission('visit.update');
    const canCompleteVisit = hasPermission('visit.complete');
    const canCreateReport = hasPermission('investigation.create');

    const [activeTab, setActiveTab] = useState<VisitTab>(initialTab);
    const [visitListFilters, setVisitListFilters] = useState<VisitPlanFilters>({
        page: 1,
        limit: 10,
        case_id: initialCaseId || undefined,
        investigator_id: investigatorId,
    });
    const [noPlanPagination, setNoPlanPagination] = useState<PaginationState>({
        pageIndex: 0,
        pageSize: 10,
    });
    const [caseIdInput, setCaseIdInput] = useState(initialCaseId);
    const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
    const [bulkForm, setBulkForm] = useState<BulkFormState>({ visit_type: 'HOME', visit_date: '', address: '' });
    const [bulkResults, setBulkResults] = useState<BulkCreateVisitPlanResult[]>([]);
    const [isDialogOpen, setIsDialogOpen] = useState(shouldOpenCreate && !!initialCaseId);
    const [isCaseIdReadonly, setIsCaseIdReadonly] = useState(readonlyFromQuery);
    const [formData, setFormData] = useState<SingleFormState>({
        case_id: initialCaseId,
        visit_type: 'HOME',
        visit_date: '',
        address: '',
    });

    const resolvedVisitListFilters = useMemo(
        () => ({ ...visitListFilters, investigator_id: isInvestigator ? investigatorId : visitListFilters.investigator_id }),
        [investigatorId, isInvestigator, visitListFilters]
    );

    const { data, isLoading, error } = useQuery({
        queryKey: ['visit-plans', resolvedVisitListFilters],
        queryFn: () => visitPlanService.getVisitPlans(resolvedVisitListFilters),
        enabled: !isInvestigator || !!investigatorId,
    });

    const { data: casesWithoutPlanRes, isLoading: isCasesWithoutPlanLoading } = useQuery({
        queryKey: ['cases-without-plan', investigatorId, isInvestigator, noPlanPagination],
        queryFn: () =>
            caseService.getCases({
                page: noPlanPagination.pageIndex + 1,
                limit: noPlanPagination.pageSize,
                investigator_id: isInvestigator ? investigatorId : undefined,
                without_visit: true,
            }),
        enabled: !isInvestigator || !!investigatorId,
    });

    const plans = data?.data ?? [];
    const pagination = data?.pagination;
    const casesWithoutPlanData = casesWithoutPlanRes?.data;
    const casesWithoutPlan = useMemo(() => casesWithoutPlanData ?? [], [casesWithoutPlanData]);
    const casesWithoutPlanPagination = casesWithoutPlanRes?.pagination;
    const selectedCases = useMemo(() => casesWithoutPlan.filter((item) => rowSelection[item.id]), [casesWithoutPlan, rowSelection]);

    const createMutation = useMutation({
        mutationFn: (payload: CreateVisitPlanRequest) => visitPlanService.createVisitPlan(payload),
        onSuccess: (response) => {
            if (response.success) {
                toast.success('Visit plan created successfully.');
                setIsDialogOpen(false);
                setIsCaseIdReadonly(false);
                setFormData({ case_id: '', visit_type: 'HOME', visit_date: '', address: '' });
                invalidateVisitQueries(queryClient);
            } else {
                toast.error(response.message || 'Failed to create visit plan');
            }
        },
        onError: (err: unknown) => {
            const message = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Failed to create visit plan';
            toast.error(message);
        },
    });

    const bulkCreateMutation = useMutation({
        mutationFn: () =>
            visitPlanService.createVisitPlansBulk({
                case_ids: selectedCases.map((item) => item.id),
                visit_type: bulkForm.visit_type,
                visit_date: bulkForm.visit_date,
                address: bulkForm.address.trim() || undefined,
            }),
        onSuccess: (response) => {
            const results = response.data?.results ?? [];
            setBulkResults(results);
            const successCount = results.filter((item) => item.success).length;
            const failCount = results.length - successCount;

            if (successCount > 0) {
                toast.success(`${successCount} visit plan(s) created.`);
                invalidateVisitQueries(queryClient);
                setRowSelection({});
            }
            if (failCount > 0) {
                toast.error(`${failCount} visit plan(s) failed to create.`);
            }
            if (results.length === 0) {
                toast.error(response.message || 'No visit plan created.');
            }
        },
        onError: (err: unknown) => {
            const message = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Failed to create visit plans';
            toast.error(message);
        },
    });

    const statusMutation = useMutation({
        mutationFn: ({ id, status }: { id: string; status: VisitStatus }) => visitPlanService.updateVisitStatus(id, { status }),
        onSuccess: (response) => {
            if (response.success) {
                toast.success('Visit status updated.');
                invalidateVisitQueries(queryClient);
            } else {
                toast.error(response.message || 'Failed to update status');
            }
        },
        onError: (err: unknown) => {
            const message = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Failed to update status';
            toast.error(message);
        },
    });

    const setTabWithQuery = (tab: VisitTab) => {
        setActiveTab(tab);
        const params = new URLSearchParams();
        if (tab !== 'without-plan') params.set('tab', tab);
        if (resolvedVisitListFilters.case_id) params.set('case_id', resolvedVisitListFilters.case_id);
        router.replace(params.toString() ? `${pathname}?${params.toString()}` : pathname, { scroll: false });
    };

    const openCreateModal = (item: Pick<CaseItem, 'id' | 'home_address'> | { id: string; home_address?: string | null }, readOnlyCaseId = true) => {
        setFormData({ case_id: item.id, visit_type: 'HOME', visit_date: '', address: item.home_address || '' });
        setIsCaseIdReadonly(readOnlyCaseId);
        setIsDialogOpen(true);
    };

    const visitColumns: ColumnDef<VisitPlan>[] = useMemo(
        () => [
            {
                accessorKey: 'case_number',
                header: 'Case Number',
                meta: { headerClassName: 'w-[170px]', cellClassName: 'w-[170px]' },
                cell: ({ row }) => <span className="font-mono text-sm">{row.original.case_number || 'UNASSIGNED'}</span>,
            },
            {
                accessorKey: 'visit_type',
                header: 'Visit Type',
                meta: { headerClassName: 'w-[120px]', cellClassName: 'w-[120px]' },
                cell: ({ row }) => <Badge variant="outline">{row.original.visit_type}</Badge>,
            },
            {
                accessorKey: 'visit_date',
                header: 'Visit Date',
                meta: { headerClassName: 'w-[140px]', cellClassName: 'w-[140px]' },
                cell: ({ row }) => new Date(row.original.visit_date).toLocaleDateString(),
            },
            {
                accessorKey: 'address',
                header: 'Address',
                meta: { headerClassName: 'w-[260px]', cellClassName: 'w-[260px]' },
                cell: ({ row }) => <TruncatedCell value={row.original.address} className="max-w-[220px]" />,
            },
            {
                accessorKey: 'status',
                header: 'Status',
                meta: { headerClassName: 'w-[140px]', cellClassName: 'w-[140px]' },
                cell: ({ row }) => <StatusBadge status={row.original.status} />,
            },
            {
                id: 'actions',
                header: 'Actions',
                enableSorting: false,
                meta: { headerClassName: 'w-[260px]', cellClassName: 'w-[260px]' },
                cell: ({ row }) => (
                    <div className="flex flex-wrap gap-2">
                        {row.original.status === 'PLANNED' && canUpdateVisit && (
                            <Button size="sm" variant="outline" className="rounded-2xl" onClick={() => statusMutation.mutate({ id: row.original.id, status: 'IN_PROGRESS' })}>Start</Button>
                        )}
                        {row.original.status === 'IN_PROGRESS' && canCompleteVisit && (
                            <Button size="sm" className="rounded-2xl" onClick={() => statusMutation.mutate({ id: row.original.id, status: 'COMPLETED' })}>Complete</Button>
                        )}
                        {row.original.status !== 'COMPLETED' && row.original.status !== 'CANCELLED' && canUpdateVisit && (
                            <Button size="sm" variant="destructive" className="rounded-2xl" onClick={() => statusMutation.mutate({ id: row.original.id, status: 'CANCELLED' })}>Cancel</Button>
                        )}
                        {row.original.status === 'COMPLETED' && (
                            canCreateReport ? (
                                <Button size="sm" className="rounded-2xl" asChild>
                                    <Link href={`/dashboard/investigation-reports/create?case_id=${row.original.case_id}`}>Create Report</Link>
                                </Button>
                            ) : (
                                <Button size="sm" className="rounded-2xl" disabled title="Kamu tidak punya permission create report.">Create Report</Button>
                            )
                        )}
                        {row.original.status === 'CANCELLED' && (
                            canCreateVisit ? (
                                <Button size="sm" variant="outline" className="rounded-2xl" onClick={() => openCreateModal({ id: row.original.case_id }, true)}>Update Visit Plan</Button>
                            ) : (
                                <Button size="sm" variant="outline" className="rounded-2xl" disabled title="Kamu tidak punya permission create visit plan.">Update Visit Plan</Button>
                            )
                        )}
                    </div>
                ),
            },
        ],
        [canCompleteVisit, canCreateReport, canCreateVisit, canUpdateVisit, statusMutation]
    );

    const noPlanCaseColumns: ColumnDef<CaseItem>[] = useMemo(
        () => [
            {
                id: 'select',
                header: ({ table }) => (
                    <Checkbox checked={table.getIsAllPageRowsSelected() || (table.getIsSomePageRowsSelected() && 'indeterminate')} onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)} aria-label="Select all rows" />
                ),
                meta: { headerClassName: 'w-[56px]', cellClassName: 'w-[56px]' },
                cell: ({ row }) => <Checkbox checked={row.getIsSelected()} onCheckedChange={(value) => row.toggleSelected(!!value)} aria-label="Select row" />,
                enableSorting: false,
                enableHiding: false,
            },
            {
                accessorKey: 'case_number',
                header: 'Case Number',
                meta: { headerClassName: 'w-[170px]', cellClassName: 'w-[170px]' },
                cell: ({ row }) => <span className="font-mono text-sm">{row.original.case_number || 'UNASSIGNED'}</span>,
            },
            {
                accessorKey: 'user_id',
                header: 'User ID',
                meta: { headerClassName: 'w-[180px]', cellClassName: 'w-[180px]' },
                cell: ({ row }) => <TruncatedCell value={row.original.user_id || '-'} className="max-w-[140px] font-mono text-xs" />,
            },
            {
                accessorKey: 'home_address',
                header: 'Home Address',
                meta: { headerClassName: 'w-[280px]', cellClassName: 'w-[280px]' },
                cell: ({ row }) => <TruncatedCell value={row.original.home_address || '-'} className="max-w-[240px]" />,
            },
            {
                accessorKey: 'status',
                header: 'Status',
                meta: { headerClassName: 'w-[130px]', cellClassName: 'w-[130px]' },
                cell: ({ row }) => <Badge variant="outline">{row.original.status}</Badge>,
            },
            {
                accessorKey: 'investigator_name',
                header: 'Investigator',
                meta: { headerClassName: 'w-[220px]', cellClassName: 'w-[220px]' },
                cell: ({ row }) => <TruncatedCell value={row.original.investigator_name || 'Unassigned'} className="max-w-[180px] font-medium" />,
            },
            {
                id: 'actions',
                header: 'Actions',
                meta: { headerClassName: 'w-[180px]', cellClassName: 'w-[180px]' },
                cell: ({ row }) => (
                    canCreateVisit ? (
                        <Button size="sm" className="rounded-2xl" onClick={() => openCreateModal(row.original, true)}>Create Visit Plan</Button>
                    ) : (
                        <Button size="sm" className="rounded-2xl" disabled title="Kamu tidak punya permission create visit plan.">Create Visit Plan</Button>
                    )
                ),
            },
        ],
        [canCreateVisit]
    );

    const handlePaginationChange = (updater: PaginationState | ((prev: PaginationState) => PaginationState)) => {
        const next = typeof updater === 'function' ? updater({ pageIndex: (resolvedVisitListFilters.page ?? 1) - 1, pageSize: resolvedVisitListFilters.limit ?? 10 }) : updater;
        setVisitListFilters((prev) => ({ ...prev, page: next.pageIndex + 1, limit: next.pageSize }));
    };

    const handleNoPlanPaginationChange = (updater: PaginationState | ((prev: PaginationState) => PaginationState)) => {
        setNoPlanPagination((prev) => (typeof updater === 'function' ? updater(prev) : updater));
    };

    const handleStatusChange = (value: string) => {
        setVisitListFilters((prev) => ({ ...prev, status: value === 'all' ? undefined : (value as VisitStatus), page: 1 }));
    };

    const applyCaseFilter = () => {
        const nextCaseId = caseIdInput.trim() || undefined;
        setVisitListFilters((prev) => ({ ...prev, case_id: nextCaseId, page: 1 }));
        const params = new URLSearchParams();
        params.set('tab', 'visit-list');
        if (nextCaseId) params.set('case_id', nextCaseId);
        router.replace(`${pathname}?${params.toString()}`, { scroll: false });
        setActiveTab('visit-list');
    };

    const handleResetFilters = () => {
        setCaseIdInput('');
        setVisitListFilters({ page: 1, limit: 10, investigator_id: investigatorId });
        router.replace(pathname, { scroll: false });
        setActiveTab('without-plan');
    };

    const handleBulkCreate = () => {
        if (!bulkForm.visit_date) {
            toast.error('Visit date is required for bulk create.');
            return;
        }
        if (selectedCases.length === 0) {
            toast.error('Select at least one case first.');
            return;
        }
        bulkCreateMutation.mutate();
    };

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-bold tracking-tight">Visit Plans</h1>
                <p className="mt-2 text-muted-foreground">Plan and track field visits for investigations.</p>
            </div>

            <Tabs value={activeTab} onValueChange={(value) => setTabWithQuery(value as VisitTab)} className="w-full">
                <TabsList className="grid w-full max-w-[480px] grid-cols-2 rounded-2xl">
                    <TabsTrigger value="without-plan">Cases Without Visit Plan</TabsTrigger>
                    <TabsTrigger value="visit-list">Visit Plan List</TabsTrigger>
                </TabsList>

                <TabsContent value="without-plan" className="pt-4">
                    <Card>
                        <CardHeader>
                            <CardTitle>Cases Without Visit Plan</CardTitle>
                            <CardDescription>{isInvestigator ? 'Only your assigned cases that do not have any visit plan yet.' : 'Cases without visit plan yet.'}</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-5">
                            <div className="grid gap-4 rounded-[24px] border border-border/70 bg-background/65 p-4 md:grid-cols-[1.1fr_1fr_1.3fr_auto] md:items-end">
                                <div className="space-y-2">
                                    <label className="text-sm font-medium">Visit Type</label>
                                    <Select value={bulkForm.visit_type} onValueChange={(value) => setBulkForm((prev) => ({ ...prev, visit_type: value as VisitType }))}>
                                        <SelectTrigger className="rounded-2xl"><SelectValue /></SelectTrigger>
                                        <SelectContent>{VISIT_TYPES.map((type) => <SelectItem key={type} value={type}>{type}</SelectItem>)}</SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-sm font-medium">Visit Date</label>
                                    <Input type="date" className="rounded-2xl" value={bulkForm.visit_date} onChange={(event) => setBulkForm((prev) => ({ ...prev, visit_date: event.target.value }))} />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-sm font-medium">Shared Address</label>
                                    <Textarea className="min-h-11 rounded-2xl" placeholder="Optional. Leave empty to use each case home address." value={bulkForm.address} onChange={(event) => setBulkForm((prev) => ({ ...prev, address: event.target.value }))} />
                                </div>
                                <div className="flex flex-col gap-2">
                                    <Button className="rounded-2xl" onClick={handleBulkCreate} disabled={!canCreateVisit || bulkCreateMutation.isPending || selectedCases.length === 0}>{bulkCreateMutation.isPending ? 'Creating...' : `Create for ${selectedCases.length || 0} Case(s)`}</Button>
                                    <Button variant="outline" className="rounded-2xl" onClick={() => setRowSelection({})}>Clear Selection</Button>
                                </div>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-3 rounded-[22px] border border-border/70 bg-primary/5 px-4 py-3 text-sm text-muted-foreground">
                                <span><strong className="text-foreground">{selectedCases.length}</strong> case(s) selected for bulk visit plan.</span>
                                <span>{bulkForm.address.trim() ? 'Shared address will be used for all selected cases.' : 'Empty shared address means each case will use its own home address.'}</span>
                            </div>

                            {bulkResults.length > 0 && (
                                <div className="grid gap-2 rounded-[22px] border border-border/70 bg-background/70 p-4">
                                    <p className="text-sm font-semibold text-foreground">Latest Bulk Result</p>
                                    {bulkResults.map((result) => (
                                        <div key={`${result.case_id}-${result.visit_plan_id || result.message}`} className="flex items-start justify-between gap-3 rounded-2xl border border-border/60 bg-muted/25 px-3 py-2 text-sm">
                                            <div className="min-w-0">
                                                <p className="font-mono text-xs text-muted-foreground">{result.case_id}</p>
                                                <p className="truncate" title={result.message || ''}>{result.message || (result.success ? 'Visit plan created' : 'Failed to create')}</p>
                                            </div>
                                            <Badge variant={result.success ? 'secondary' : 'destructive'}>{result.success ? 'Success' : 'Failed'}</Badge>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {isCasesWithoutPlanLoading && <div className="flex items-center justify-center py-8 text-muted-foreground">Loading cases...</div>}
                            {!isCasesWithoutPlanLoading && casesWithoutPlan.length === 0 && (
                                <div className="flex flex-col items-center justify-center py-10 text-muted-foreground"><Calendar className="mb-3 h-10 w-10" />No cases without visit plan.</div>
                            )}
                            {!isCasesWithoutPlanLoading && casesWithoutPlan.length > 0 && (
                                <DataTable
                                    columns={noPlanCaseColumns}
                                    data={casesWithoutPlan}
                                    searchPlaceholder="Search case number, user ID, or address..."
                                    pagination={noPlanPagination}
                                    onPaginationChange={handleNoPlanPaginationChange}
                                    pageCount={casesWithoutPlanPagination?.total_pages}
                                    manualPagination
                                    totalRows={casesWithoutPlanPagination?.total}
                                    enableRowSelection
                                    rowSelection={rowSelection}
                                    onRowSelectionChange={setRowSelection}
                                    getRowId={(row) => row.id}
                                />
                            )}
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="visit-list" className="space-y-6 pt-4">
                    <Card>
                        <CardHeader>
                            <CardTitle>Filters</CardTitle>
                            <CardDescription>{isInvestigator ? 'Filter visit plans by status.' : 'Filter visit plans by status or case.'}</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className={`grid gap-4 ${isInvestigator ? 'md:grid-cols-2' : 'md:grid-cols-3'}`}>
                                <div>
                                    <Select value={resolvedVisitListFilters.status || 'all'} onValueChange={handleStatusChange}>
                                        <SelectTrigger className="rounded-2xl"><SelectValue placeholder="All Statuses" /></SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="all">All Statuses</SelectItem>
                                            {STATUS_OPTIONS.map((status) => <SelectItem key={status} value={status}>{status.replace('_', ' ')}</SelectItem>)}
                                        </SelectContent>
                                    </Select>
                                </div>
                                {!isInvestigator && (
                                    <div className="flex gap-2">
                                        <Input className="rounded-2xl" placeholder="Case ID" value={caseIdInput} onChange={(event) => setCaseIdInput(event.target.value)} />
                                        <Button variant="outline" className="rounded-2xl" onClick={applyCaseFilter}>Apply</Button>
                                    </div>
                                )}
                                {isInvestigator && (
                                    <div className="rounded-[22px] border border-border/70 bg-primary/5 px-4 py-2.5 text-sm text-muted-foreground">
                                        {resolvedVisitListFilters.case_id ? `Focused on case ${resolvedVisitListFilters.case_id}.` : 'Showing your assigned visit plans.'}
                                    </div>
                                )}
                                <div className="flex items-end">
                                    <Button variant="outline" className="w-full rounded-2xl" onClick={handleResetFilters}>Reset Filters</Button>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>Visit Plan List</CardTitle>
                            <CardDescription>All scheduled visits across cases</CardDescription>
                        </CardHeader>
                        <CardContent>
                            {isLoading && <div className="flex items-center justify-center py-8 text-muted-foreground">Loading visit plans...</div>}
                            {error && <div className="py-8 text-center text-destructive">Failed to load visit plans.</div>}
                            {!isLoading && !error && plans.length > 0 && (
                                <DataTable
                                    columns={visitColumns}
                                    data={plans}
                                    searchPlaceholder="Search case number or address..."
                                    pagination={{ pageIndex: (resolvedVisitListFilters.page ?? 1) - 1, pageSize: resolvedVisitListFilters.limit ?? 10 }}
                                    onPaginationChange={handlePaginationChange}
                                    pageCount={pagination?.total_pages}
                                    manualPagination
                                    totalRows={pagination?.total}
                                />
                            )}
                            {!isLoading && !error && plans.length === 0 && (
                                <div className="flex flex-col items-center justify-center py-10 text-muted-foreground"><Calendar className="mb-3 h-10 w-10" />No visit plans found.</div>
                            )}
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>

            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Create Visit Plan</DialogTitle>
                        <DialogDescription>Schedule a new visit for a case</DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Case ID</label>
                            <Input className="rounded-2xl" placeholder="Case UUID" value={formData.case_id} readOnly={isCaseIdReadonly} onChange={(event) => setFormData((prev) => ({ ...prev, case_id: event.target.value }))} />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Visit Type</label>
                            <Select value={formData.visit_type} onValueChange={(value) => setFormData((prev) => ({ ...prev, visit_type: value as VisitType }))}>
                                <SelectTrigger className="rounded-2xl"><SelectValue /></SelectTrigger>
                                <SelectContent>{VISIT_TYPES.map((type) => <SelectItem key={type} value={type}>{type}</SelectItem>)}</SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Visit Date</label>
                            <Input className="rounded-2xl" type="date" value={formData.visit_date} onChange={(event) => setFormData((prev) => ({ ...prev, visit_date: event.target.value }))} />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Address</label>
                            <Textarea className="rounded-2xl" placeholder="Visit address" value={formData.address} onChange={(event) => setFormData((prev) => ({ ...prev, address: event.target.value }))} />
                        </div>
                        <Button className="w-full rounded-2xl" onClick={() => createMutation.mutate(formData)} disabled={createMutation.isPending}>
                            <MapPin className="mr-2 h-4 w-4" />{createMutation.isPending ? 'Creating...' : 'Create Visit Plan'}
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
}

function invalidateVisitQueries(queryClient: ReturnType<typeof useQueryClient>) {
    queryClient.invalidateQueries({ queryKey: ['visit-plans'] });
    queryClient.invalidateQueries({ queryKey: ['cases-without-plan'] });
    queryClient.invalidateQueries({ queryKey: ['cases'] });
}

function TruncatedCell({ value, className }: { value: string; className?: string }) {
    return <span className={className} title={value}><span className="block truncate">{value}</span></span>;
}

function StatusBadge({ status }: { status: VisitStatus }) {
    const variants: Record<VisitStatus, 'default' | 'secondary' | 'destructive' | 'outline'> = {
        PLANNED: 'outline', IN_PROGRESS: 'default', COMPLETED: 'secondary', CANCELLED: 'destructive',
    };
    return <Badge variant={variants[status]}>{status.replace('_', ' ')}</Badge>;
}



