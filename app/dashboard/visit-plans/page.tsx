'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ColumnDef, PaginationState } from '@tanstack/react-table';
import { Calendar, MapPin } from 'lucide-react';
import { toast } from 'sonner';

import { caseService } from '@/services/case-service';
import { visitPlanService, VisitPlanFilters } from '@/services/visit-plan-service';
import type { CaseItem } from '@/types/case';
import type { CreateVisitPlanRequest, VisitPlan, VisitStatus, VisitType } from '@/types/visit-plan';
import { useAuthStore } from '@/store/auth-store';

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

export default function VisitPlansPage() {
    const queryClient = useQueryClient();
    const { hasPermission, hasRole, user } = useAuthStore();
    const isInvestigator = hasRole('INVESTIGATOR');
    const searchParams = useSearchParams();

    const canCreateVisit = hasPermission('visit.create');
    const canUpdateVisit = hasPermission('visit.update');
    const canCompleteVisit = hasPermission('visit.complete');
    const canCreateReport = hasPermission('investigation.create');

    const initialCaseId = searchParams.get('case_id') || '';
    const shouldOpenCreate = searchParams.get('open_create') === '1';
    const readonlyFromQuery = searchParams.get('readonly_case') === '1';

    const [filters, setFilters] = useState<VisitPlanFilters>({
        page: 1,
        limit: 10,
        case_id: initialCaseId || undefined,
        investigator_id: isInvestigator ? user?.id : undefined,
    });
    const [noPlanPagination, setNoPlanPagination] = useState<PaginationState>({
        pageIndex: 0,
        pageSize: 10,
    });
    const [caseIdInput, setCaseIdInput] = useState(initialCaseId);
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [isCaseIdReadonly, setIsCaseIdReadonly] = useState(readonlyFromQuery);
    const [formData, setFormData] = useState<CreateVisitPlanRequest>({
        case_id: initialCaseId,
        visit_type: 'HOME',
        visit_date: '',
        address: '',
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

    useEffect(() => {
        if (initialCaseId) {
            setFormData((prev) => ({ ...prev, case_id: initialCaseId }));
        }
        if (shouldOpenCreate && initialCaseId) {
            setIsDialogOpen(true);
            setIsCaseIdReadonly(readonlyFromQuery);
        }
    }, [initialCaseId, shouldOpenCreate, readonlyFromQuery]);

    const { data, isLoading, error } = useQuery({
        queryKey: ['visit-plans', filters],
        queryFn: () => visitPlanService.getVisitPlans(filters),
    });

    const { data: casesWithoutPlanRes, isLoading: isCasesWithoutPlanLoading } = useQuery({
        queryKey: ['cases-without-plan', user?.id, isInvestigator, noPlanPagination],
        queryFn: () =>
            caseService.getCases({
                page: noPlanPagination.pageIndex + 1,
                limit: noPlanPagination.pageSize,
                investigator_id: isInvestigator ? user?.id : undefined,
                without_visit: true,
            }),
        enabled: !!user?.id || !isInvestigator,
    });

    const createMutation = useMutation({
        mutationFn: (payload: CreateVisitPlanRequest) => visitPlanService.createVisitPlan(payload),
        onSuccess: (response) => {
            if (response.success) {
                toast.success('Visit plan created successfully.');
                setIsDialogOpen(false);
                setIsCaseIdReadonly(false);
                setFormData({ case_id: '', visit_type: 'HOME', visit_date: '', address: '' });
                queryClient.invalidateQueries({ queryKey: ['visit-plans'] });
                queryClient.invalidateQueries({ queryKey: ['cases-without-plan'] });
                queryClient.invalidateQueries({ queryKey: ['cases'] });
            } else {
                toast.error(response.message || 'Failed to create visit plan');
            }
        },
        onError: (err: unknown) => {
            const message =
                (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
                'Failed to create visit plan';
            toast.error(message);
        },
    });

    const statusMutation = useMutation({
        mutationFn: ({ id, status }: { id: string; status: VisitStatus }) =>
            visitPlanService.updateVisitStatus(id, { status }),
        onSuccess: (response) => {
            if (response.success) {
                toast.success('Visit status updated.');
                queryClient.invalidateQueries({ queryKey: ['visit-plans'] });
                queryClient.invalidateQueries({ queryKey: ['cases'] });
            } else {
                toast.error(response.message || 'Failed to update status');
            }
        },
        onError: (err: unknown) => {
            const message =
                (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
                'Failed to update status';
            toast.error(message);
        },
    });

    const plans = data?.data ?? [];
    const pagination = data?.pagination;
    const casesWithoutPlan = casesWithoutPlanRes?.data ?? [];
    const casesWithoutPlanPagination = casesWithoutPlanRes?.pagination;

    const openCreateModal = (caseId: string, readOnlyCaseId = true) => {
        setFormData((prev) => ({ ...prev, case_id: caseId }));
        setIsCaseIdReadonly(readOnlyCaseId);
        setIsDialogOpen(true);
    };

    const visitColumns: ColumnDef<VisitPlan>[] = useMemo(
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
                accessorKey: 'visit_type',
                header: 'Visit Type',
                cell: ({ row }) => <Badge variant="outline">{row.original.visit_type}</Badge>,
            },
            {
                accessorKey: 'visit_date',
                header: 'Visit Date',
                cell: ({ row }) => new Date(row.original.visit_date).toLocaleDateString(),
            },
            {
                accessorKey: 'status',
                header: 'Status',
                cell: ({ row }) => <StatusBadge status={row.original.status} />,
            },
            {
                id: 'actions',
                header: 'Actions',
                enableSorting: false,
                cell: ({ row }) => (
                    <div className="flex flex-wrap gap-2">
                        {row.original.status === 'PLANNED' && canUpdateVisit && (
                            <Button
                                size="sm"
                                variant="outline"
                                onClick={() => statusMutation.mutate({ id: row.original.id, status: 'IN_PROGRESS' })}
                            >
                                Start
                            </Button>
                        )}
                        {row.original.status === 'IN_PROGRESS' && canCompleteVisit && (
                            <Button
                                size="sm"
                                onClick={() => statusMutation.mutate({ id: row.original.id, status: 'COMPLETED' })}
                            >
                                Complete
                            </Button>
                        )}
                        {row.original.status !== 'COMPLETED' &&
                            row.original.status !== 'CANCELLED' &&
                            canUpdateVisit && (
                                <Button
                                    size="sm"
                                    variant="destructive"
                                    onClick={() => statusMutation.mutate({ id: row.original.id, status: 'CANCELLED' })}
                                >
                                    Cancel
                                </Button>
                            )}
                        {row.original.status === 'COMPLETED' && (
                            canCreateReport ? (
                                <Button size="sm" asChild>
                                    <Link href={`/dashboard/investigation-reports/create?case_id=${row.original.case_id}`}>
                                        Create Report
                                    </Link>
                                </Button>
                            ) : (
                                <Button size="sm" disabled title="Kamu tidak punya permission create report.">
                                    Create Report
                                </Button>
                            )
                        )}
                        {row.original.status === 'CANCELLED' && (
                            canCreateVisit ? (
                                <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => openCreateModal(row.original.case_id, true)}
                                >
                                    Update Visit Plan
                                </Button>
                            ) : (
                                <Button size="sm" variant="outline" disabled title="Kamu tidak punya permission create visit plan.">
                                    Update Visit Plan
                                </Button>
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
                accessorKey: 'case_number',
                header: 'Case Number',
                cell: ({ row }) => <span className="font-mono text-sm">{row.original.case_number || 'UNASSIGNED'}</span>,
            },
            {
                accessorKey: 'status',
                header: 'Status',
                cell: ({ row }) => <Badge variant="outline">{row.original.status}</Badge>,
            },
            {
                accessorKey: 'investigator_name',
                header: 'Investigator',
                cell: ({ row }) => <span>{row.original.investigator_name || 'Unassigned'}</span>,
            },
            {
                id: 'actions',
                header: 'Actions',
                cell: ({ row }) => (
                    canCreateVisit ? (
                        <Button size="sm" onClick={() => openCreateModal(row.original.id, true)}>
                            Create Visit Plan
                        </Button>
                    ) : (
                        <Button size="sm" disabled title="Kamu tidak punya permission create visit plan.">
                            Create Visit Plan
                        </Button>
                    )
                ),
            },
        ],
        [canCreateVisit]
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

    const handleNoPlanPaginationChange = (updater: PaginationState | ((prev: PaginationState) => PaginationState)) => {
        const next = typeof updater === 'function' ? updater(noPlanPagination) : updater;
        setNoPlanPagination(next);
    };

    const handleStatusChange = (value: string) => {
        setFilters((prev) => ({
            ...prev,
            status: value === 'all' ? undefined : (value as VisitStatus),
            page: 1,
        }));
    };

    const applyCaseFilter = () => {
        setFilters((prev) => ({
            ...prev,
            case_id: caseIdInput.trim() || undefined,
            page: 1,
        }));
    };

    const handleResetFilters = () => {
        setCaseIdInput('');
        setFilters({
            page: 1,
            limit: 10,
            investigator_id: isInvestigator ? user?.id : undefined,
        });
    };

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-bold tracking-tight">Visit Plans</h1>
                <p className="text-muted-foreground mt-2">
                    Plan and track field visits for investigations.
                </p>
            </div>

            <Tabs defaultValue="without-plan" className="w-full">
                <TabsList className="grid w-full max-w-[480px] grid-cols-2">
                    <TabsTrigger value="without-plan">Cases Without Visit Plan</TabsTrigger>
                    <TabsTrigger value="visit-list">Visit Plan List</TabsTrigger>
                </TabsList>

                <TabsContent value="without-plan" className="pt-4">
                    <Card>
                        <CardHeader>
                            <CardTitle>Cases Without Visit Plan</CardTitle>
                            <CardDescription>
                                {isInvestigator
                                    ? 'Only your assigned cases that do not have any visit plan yet.'
                                    : 'Cases without visit plan yet.'}
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            {isCasesWithoutPlanLoading && (
                                <div className="flex items-center justify-center py-8 text-muted-foreground">
                                    Loading cases...
                                </div>
                            )}

                            {!isCasesWithoutPlanLoading && casesWithoutPlan.length === 0 && (
                                <div className="flex flex-col items-center justify-center py-10 text-muted-foreground">
                                    <Calendar className="h-10 w-10 mb-3" />
                                    No cases without visit plan.
                                </div>
                            )}

                            {!isCasesWithoutPlanLoading && casesWithoutPlan.length > 0 && (
                                <DataTable
                                    columns={noPlanCaseColumns}
                                    data={casesWithoutPlan}
                                    searchPlaceholder="Search case number..."
                                    pagination={noPlanPagination}
                                    onPaginationChange={handleNoPlanPaginationChange}
                                    pageCount={casesWithoutPlanPagination?.total_pages}
                                    manualPagination
                                    totalRows={casesWithoutPlanPagination?.total}
                                />
                            )}
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="visit-list" className="space-y-6 pt-4">
                    <Card>
                        <CardHeader>
                            <CardTitle>Filters</CardTitle>
                            <CardDescription>
                                {isInvestigator ? 'Filter visit plans by status.' : 'Filter visit plans by status or case.'}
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
                                            {STATUS_OPTIONS.map((status) => (
                                                <SelectItem key={status} value={status}>
                                                    {status.replace('_', ' ')}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>

                                {!isInvestigator && (
                                    <div className="flex gap-2">
                                        <Input
                                            placeholder="Case ID"
                                            value={caseIdInput}
                                            onChange={(event) => setCaseIdInput(event.target.value)}
                                        />
                                        <Button variant="outline" onClick={applyCaseFilter}>
                                            Apply
                                        </Button>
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
                            <CardTitle>Visit Plan List</CardTitle>
                            <CardDescription>All scheduled visits across cases</CardDescription>
                        </CardHeader>
                        <CardContent>
                            {isLoading && (
                                <div className="flex items-center justify-center py-8 text-muted-foreground">
                                    Loading visit plans...
                                </div>
                            )}

                            {error && (
                                <div className="text-destructive py-8 text-center">
                                    Failed to load visit plans.
                                </div>
                            )}

                            {!isLoading && !error && plans.length > 0 && (
                                <DataTable
                                    columns={visitColumns}
                                    data={plans}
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

                            {!isLoading && !error && plans.length === 0 && (
                                <div className="flex flex-col items-center justify-center py-10 text-muted-foreground">
                                    <Calendar className="h-10 w-10 mb-3" />
                                    No visit plans found.
                                </div>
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
                            <Input
                                placeholder="Case UUID"
                                value={formData.case_id}
                                readOnly={isCaseIdReadonly}
                                onChange={(event) => setFormData((prev) => ({ ...prev, case_id: event.target.value }))}
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Visit Type</label>
                            <Select
                                value={formData.visit_type}
                                onValueChange={(value) => setFormData((prev) => ({ ...prev, visit_type: value as VisitType }))}
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {VISIT_TYPES.map((type) => (
                                        <SelectItem key={type} value={type}>
                                            {type}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Visit Date</label>
                            <Input
                                type="date"
                                value={formData.visit_date}
                                onChange={(event) => setFormData((prev) => ({ ...prev, visit_date: event.target.value }))}
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Address</label>
                            <Textarea
                                placeholder="Visit address"
                                value={formData.address}
                                onChange={(event) => setFormData((prev) => ({ ...prev, address: event.target.value }))}
                            />
                        </div>
                        <Button
                            className="w-full"
                            onClick={() => createMutation.mutate(formData)}
                            disabled={createMutation.isPending}
                        >
                            <MapPin className="h-4 w-4 mr-2" />
                            {createMutation.isPending ? 'Creating...' : 'Create Visit Plan'}
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
}

function StatusBadge({ status }: { status: VisitStatus }) {
    const variants: Record<VisitStatus, 'default' | 'secondary' | 'destructive' | 'outline'> = {
        PLANNED: 'outline',
        IN_PROGRESS: 'default',
        COMPLETED: 'secondary',
        CANCELLED: 'destructive',
    };

    return <Badge variant={variants[status]}>{status.replace('_', ' ')}</Badge>;
}
