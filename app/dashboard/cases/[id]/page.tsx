'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ArrowLeft, ClipboardSignature, MapPin } from 'lucide-react';
import Link from 'next/link';

import { caseService } from '@/services/case-service';
import type { CaseStatus } from '@/types/case';
import { useAuthStore } from '@/store/auth-store';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ClipboardList } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';

export default function CaseDetailPage() {
    const params = useParams<{ id: string }>();
    const caseId = params.id;
    const queryClient = useQueryClient();
    const { hasPermission } = useAuthStore();

    const [caseNumberInput, setCaseNumberInput] = useState('');

    const { data, isLoading, error } = useQuery({
        queryKey: ['case-detail', caseId],
        queryFn: () => caseService.getCaseById(caseId),
    });

    const assignMutation = useMutation({
        mutationFn: (caseNumber: string) => caseService.assignCaseNumber(caseId, { case_number: caseNumber }),
        onSuccess: (response) => {
            if (response.success) {
                toast.success('Case number assigned successfully.');
                setCaseNumberInput('');
                queryClient.invalidateQueries({ queryKey: ['case-detail', caseId] });
                queryClient.invalidateQueries({ queryKey: ['cases'] });
            } else {
                toast.error(response.message || 'Failed to assign case number');
            }
        },
        onError: (err: unknown) => {
            const message =
                (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
                'Failed to assign case number';
            toast.error(message);
        },
    });

    const item = data?.data;
    const canAssign = hasPermission('case.assign-number') && !item?.case_number;

    const handleAssign = () => {
        if (!caseNumberInput.trim()) {
            toast.error('Case number is required');
            return;
        }
        assignMutation.mutate(caseNumberInput.trim());
    };

    if (isLoading) {
        return (
            <div className="flex items-center justify-center py-12 text-muted-foreground">
                Loading case detail...
            </div>
        );
    }

    if (error || !item) {
        return (
            <div className="space-y-4">
                <Button variant="outline" asChild>
                    <Link href="/dashboard/cases">
                        <ArrowLeft className="h-4 w-4 mr-2" />
                        Back to Cases
                    </Link>
                </Button>
                <div className="text-destructive">Failed to load case detail.</div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">Case Detail</p>
                    <h1 className="text-3xl font-semibold tracking-tight">
                        {item.case_number || 'Unassigned Case'}
                    </h1>
                    <p className="mt-2 text-sm text-muted-foreground">
                        Created on {new Date(item.created_at).toLocaleString()}
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <Button variant="outline" asChild>
                        <Link href={`/dashboard/visit-plans?case_id=${item.id}`}>
                            <MapPin className="h-4 w-4 mr-2" />
                            View Visit Plans
                        </Link>
                    </Button>
                    <Button variant="outline" asChild>
                        <Link href={`/dashboard/investigation-reports?case_id=${item.id}`}>
                            <ClipboardList className="h-4 w-4 mr-2" />
                            Investigation Report
                        </Link>
                    </Button>
                    <Button variant="outline" asChild>
                        <Link href="/dashboard/cases">
                            <ArrowLeft className="h-4 w-4 mr-2" />
                            Back to Cases
                        </Link>
                    </Button>
                </div>
            </div>

            <div className="grid gap-4 lg:grid-cols-3">
                <Card className="lg:col-span-2">
                    <CardHeader>
                        <CardTitle>Case Summary</CardTitle>
                        <CardDescription>Core metadata for the investigation</CardDescription>
                    </CardHeader>
                    <CardContent className="grid gap-4 md:grid-cols-2">
                        <InfoField label="Case ID" value={item.id} mono />
                        <InfoField label="Task ID" value={item.task_id} mono />
                        <InfoField label="Status" value={<StatusBadge status={item.status} />} />
                        <InfoField label="Assigned Investigator" value={item.investigator_name || item.assigned_investigator || 'Unassigned'} />
                        <InfoField label="Investigator Email" value={item.investigator_email || '—'} />
                        <InfoField label="Case Number" value={item.case_number || 'Not assigned'} />
                        <InfoField label="Case Start Date" value={item.case_start_date ? new Date(item.case_start_date).toLocaleDateString() : 'Not set'} />
                        <InfoField label="Case End Date" value={item.case_end_date ? new Date(item.case_end_date).toLocaleDateString() : 'Not set'} />
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Assign Case Number</CardTitle>
                        <CardDescription>Anti Fraud only</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {!canAssign && (
                            <div className="rounded-lg border border-muted-foreground/20 bg-muted/40 p-3 text-sm text-muted-foreground">
                                {item.case_number
                                    ? 'Case number already assigned.'
                                    : 'You do not have permission to assign case numbers.'}
                            </div>
                        )}
                        {canAssign && (
                            <>
                                <Input
                                    placeholder="AF-2026-000012"
                                    value={caseNumberInput}
                                    onChange={(event) => setCaseNumberInput(event.target.value)}
                                />
                                <Button
                                    className="w-full gap-2"
                                    onClick={handleAssign}
                                    disabled={assignMutation.isPending}
                                >
                                    <ClipboardSignature className="h-4 w-4" />
                                    {assignMutation.isPending ? 'Assigning...' : 'Assign Case Number'}
                                </Button>
                            </>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}

function InfoField({ label, value, mono = false }: { label: string; value: React.ReactNode; mono?: boolean }) {
    return (
        <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">{label}</p>
            <div className={mono ? 'mt-2 font-mono text-sm text-foreground' : 'mt-2 text-sm text-foreground'}>
                {value}
            </div>
        </div>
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
