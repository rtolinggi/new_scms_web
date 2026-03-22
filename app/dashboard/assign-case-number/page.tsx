'use client';

import { useMemo, useState, type ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ColumnDef, PaginationState } from '@tanstack/react-table';
import {
    AlertCircle,
    CheckCircle2,
    Download,
    FileSpreadsheet,
    Files,
    KeyRound,
    Search,
    ShieldAlert,
} from 'lucide-react';
import { toast } from 'sonner';

import { CSVUpload } from '@/components/csv-upload';
import { DataTable } from '@/components/tables/data-table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { caseService, type CaseFilters } from '@/services/case-service';
import type { AssignCaseNumberImportResult, CaseItem } from '@/types/case';

const DEFAULT_FILTERS: CaseFilters = {
    page: 1,
    limit: 10,
    without_case_number: true,
    from_approved_mapping: true,
    exclude_closed: true,
};

export default function AssignCaseNumberPage() {
    const queryClient = useQueryClient();
    const [filters, setFilters] = useState<CaseFilters>(DEFAULT_FILTERS);
    const [rowInputs, setRowInputs] = useState<Record<string, string>>({});
    const [rowErrors, setRowErrors] = useState<Record<string, string>>({});
    const [assignedThisSession, setAssignedThisSession] = useState(0);
    const [isExportingCsv, setIsExportingCsv] = useState(false);
    const [lastImport, setLastImport] = useState<{
        fileName: string;
        totalRows: number;
        successCount: number;
        failedCount: number;
        results: AssignCaseNumberImportResult[];
    } | null>(null);

    const { data, isLoading, error } = useQuery({
        queryKey: ['assign-case-number-queue', filters],
        queryFn: () => caseService.getCases(filters),
    });

    const queue = data?.data ?? [];
    const pagination = data?.pagination;
    const failedImportResults = lastImport?.results.filter((item) => !item.success) ?? [];

    const refreshQueue = async () => {
        await queryClient.invalidateQueries({ queryKey: ['assign-case-number-queue'] });
        await queryClient.invalidateQueries({ queryKey: ['cases'] });
        setRowErrors({});
    };

    const assignMutation = useMutation({
        mutationFn: async ({ caseId, caseNumber }: { caseId: string; caseNumber: string }) => {
            return caseService.assignCaseNumber(caseId, { case_number: caseNumber });
        },
        onSuccess: async (_data, variables) => {
            setAssignedThisSession((current) => current + 1);
            setRowErrors((current) => {
                const next = { ...current };
                delete next[variables.caseId];
                return next;
            });
            setRowInputs((current) => {
                const next = { ...current };
                delete next[variables.caseId];
                return next;
            });
            toast.success('Case number assigned successfully.');
            await refreshQueue();
        },
        onError: (err: unknown, variables) => {
            const message = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Failed to assign case number';
            setRowErrors((current) => ({ ...current, [variables.caseId]: message }));
            toast.error(message);
        },
    });

    const importMutation = useMutation({
        mutationFn: async (file: File) => caseService.importAssignCaseNumbers(file),
        onSuccess: async (response, file) => {
            const importData = response.data;
            setLastImport({
                fileName: file.name,
                totalRows: importData.total_rows,
                successCount: importData.success_count,
                failedCount: importData.failed_count,
                results: importData.results,
            });
            setAssignedThisSession((current) => current + importData.success_count);

            if (importData.failed_count > 0) {
                toast.success(`Imported with partial success: ${importData.success_count} success, ${importData.failed_count} failed.`);
            } else {
                toast.success(`Imported successfully: ${importData.success_count} case numbers assigned.`);
            }
            await refreshQueue();
        },
        onError: (err: unknown) => {
            const message = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Failed to import CSV';
            toast.error(message);
        },
    });

    const metrics = useMemo(() => {
        return {
            totalPending: pagination?.total ?? queue.length,
            visibleRows: queue.length,
            assignedThisSession,
            importErrors: failedImportResults.length,
        };
    }, [assignedThisSession, failedImportResults.length, pagination?.total, queue.length]);

    const exportCsv = async () => {
        if (isExportingCsv) {
            return;
        }

        try {
            setIsExportingCsv(true);

            const exportFiltersBase: CaseFilters = {
                ...filters,
                page: 1,
                limit: 200,
            };

            const firstPage = await caseService.getCases(exportFiltersBase);
            const allRows: CaseItem[] = [...(firstPage.data ?? [])];
            const totalPages = firstPage.pagination?.total_pages ?? 1;

            for (let page = 2; page <= totalPages; page++) {
                const nextPage = await caseService.getCases({
                    ...exportFiltersBase,
                    page,
                });
                allRows.push(...(nextPage.data ?? []));
            }

            if (!allRows.length) {
                toast.error('No unassigned cases available to export.');
                return;
            }

            const csvRows = [
                ['user_id', 'listing_id', 'case_number'],
                ...allRows.map((item) => [item.user_id || '', item.listing_id || '', '']),
            ];
            const csvContent = csvRows
                .map((row) => row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(','))
                .join('\n');

            const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            const date = new Date().toISOString().slice(0, 10);
            link.href = url;
            link.download = `assign-case-number-template-${date}.csv`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);
            toast.success(`CSV template exported (${allRows.length} rows).`);
        } catch {
            toast.error('Failed to export CSV. Please try again.');
        } finally {
            setIsExportingCsv(false);
        }
    };

    const downloadErrorReport = () => {
        if (!failedImportResults.length) {
            toast.error('No failed import rows to export.');
            return;
        }

        const csvRows = [
            ['user_id', 'listing_id', 'case_number', 'message'],
            ...failedImportResults.map((item) => [item.user_id, item.listing_id, item.case_number, item.message]),
        ];
        const csvContent = csvRows
            .map((row) => row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(','))
            .join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'assign-case-number-import-errors.csv';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };

    const handleManualAssign = (caseItem: CaseItem) => {
        const value = (rowInputs[caseItem.id] || '').trim();
        if (!value) {
            setRowErrors((current) => ({ ...current, [caseItem.id]: 'case_number is required' }));
            return;
        }
        assignMutation.mutate({ caseId: caseItem.id, caseNumber: value });
    };

    const columns: ColumnDef<CaseItem>[] = [
        {
            accessorKey: 'id',
            header: 'Case ID',
            meta: { headerClassName: 'w-[170px]', cellClassName: 'w-[170px]' },
            cell: ({ row }) => (
                <span className="block truncate font-mono text-xs text-muted-foreground" title={row.original.id}>
                    {row.original.id}
                </span>
            ),
        },
        {
            accessorKey: 'user_id',
            header: 'User ID',
            meta: { headerClassName: 'w-[140px]', cellClassName: 'w-[140px]' },
            cell: ({ row }) => (
                <span className="block truncate font-mono text-sm" title={row.original.user_id || '-'}>
                    {row.original.user_id || '-'}
                </span>
            ),
        },
        {
            accessorKey: 'listing_id',
            header: 'Listing ID',
            meta: { headerClassName: 'w-[140px]', cellClassName: 'w-[140px]' },
            cell: ({ row }) => (
                <span className="block truncate font-mono text-sm" title={row.original.listing_id || '-'}>
                    {row.original.listing_id || '-'}
                </span>
            ),
        },
        {
            accessorKey: 'investigator_name',
            header: 'Investigator',
            meta: { headerClassName: 'w-[180px]', cellClassName: 'w-[180px]' },
            cell: ({ row }) => (
                <span className="block truncate font-medium" title={row.original.investigator_name || 'Unassigned'}>
                    {row.original.investigator_name || 'Unassigned'}
                </span>
            ),
        },
        {
            accessorKey: 'status',
            header: 'Status',
            meta: { headerClassName: 'w-[120px]', cellClassName: 'w-[120px]' },
            cell: ({ row }) => <StatusBadge status={row.original.status} />,
        },
        {
            accessorKey: 'created_at',
            header: 'Queued At',
            meta: { headerClassName: 'w-[130px]', cellClassName: 'w-[130px]' },
            cell: ({ row }) => new Date(row.original.created_at).toLocaleDateString(),
        },
        {
            id: 'case_number_input',
            header: 'Case Number',
            enableSorting: false,
            meta: { headerClassName: 'w-[350px]', cellClassName: 'w-[350px]' },
            cell: ({ row }) => (
                <div className="space-y-2">
                    <Input
                        value={rowInputs[row.original.id] || ''}
                        onChange={(event) => {
                            const value = event.target.value;
                            setRowInputs((current) => ({ ...current, [row.original.id]: value }));
                            setRowErrors((current) => {
                                const next = { ...current };
                                delete next[row.original.id];
                                return next;
                            });
                        }}
                        onKeyDown={(event) => {
                            if (event.key === 'Enter') {
                                event.preventDefault();
                                handleManualAssign(row.original);
                            }
                        }}
                        placeholder="e.g. AF-2026-000123"
                        className="h-10 rounded-2xl font-mono text-sm"
                    />
                    {rowErrors[row.original.id] && (
                        <p className="text-xs text-destructive">{rowErrors[row.original.id]}</p>
                    )}
                </div>
            ),
        },
        {
            id: 'actions',
            header: 'Action',
            enableSorting: false,
            meta: { headerClassName: 'w-[120px]', cellClassName: 'w-[120px]' },
            cell: ({ row }) => {
                const isPending = assignMutation.isPending && assignMutation.variables?.caseId === row.original.id;
                return (
                    <Button
                        onClick={() => handleManualAssign(row.original)}
                        disabled={isPending || !(rowInputs[row.original.id] || '').trim()}
                        className="rounded-2xl"
                    >
                        {isPending ? 'Assigning...' : 'Assign'}
                    </Button>
                );
            },
        },
    ];

    const handlePaginationChange = (updater: PaginationState | ((prev: PaginationState) => PaginationState)) => {
        const next = typeof updater === 'function'
            ? updater({ pageIndex: (filters.page ?? 1) - 1, pageSize: filters.limit ?? 10 })
            : updater;

        setFilters((current) => ({
            ...current,
            page: next.pageIndex + 1,
            limit: next.pageSize,
        }));
    };

    return (
        <div className="space-y-6">
            <section className="relative overflow-hidden rounded-4xl p-6 border border-border/70 ">
                <div className="absolute -right-16 top-0 h-40 w-40 rounded-full bg-rose-500/10 blur-3xl" />
                <div className="absolute bottom-0 left-0 h-32 w-32 rounded-full bg-amber-400/10 blur-3xl" />
                <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
                    <div className="max-w-2xl space-y-3">
                        <Badge className="rounded-full bg-rose-500/10 px-3 py-1 text-rose-700 hover:bg-rose-500/10">
                            <ShieldAlert className="mr-1.5 h-3.5 w-3.5" />
                            Anti Fraud Workspace
                        </Badge>
                        <div>
                            <h1 className="text-3xl font-bold tracking-tight">Assign Case Number</h1>
                            <p className="mt-2 text-sm text-muted-foreground">
                                Kelola antrean case yang sudah masuk tahap Anti Fraud namun belum memiliki nomor resmi. Anda bisa assign cepat per row atau bulk lewat CSV tanpa keluar dari satu halaman kerja.
                            </p>
                        </div>
                    </div>
                    <div className="flex flex-wrap gap-3">
                        <Button variant="outline" className="rounded-2xl" onClick={() => void exportCsv()} disabled={isExportingCsv}>
                            <Download className="mr-2 h-4 w-4" />
                            {isExportingCsv ? 'Exporting...' : 'Export CSV'}
                        </Button>
                    </div>
                </div>
            </section>

            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                <MetricCard title="Total Pending" value={metrics.totalPending} description="Case hasil mapping approved, tanpa nomor, status bukan CLOSED" icon={<Files className="h-4 w-4" />} />
                <MetricCard title="Visible Rows" value={metrics.visibleRows} description="Data yang sedang tampil di tabel" icon={<Search className="h-4 w-4" />} />
                <MetricCard title="Assigned This Session" value={metrics.assignedThisSession} description="Akumulasi manual + import pada sesi ini" icon={<KeyRound className="h-4 w-4" />} />
                <MetricCard title="Import Errors" value={metrics.importErrors} description="Row import yang perlu diperbaiki" icon={<AlertCircle className="h-4 w-4" />} tone="danger" />
            </div>

            <div className="grid gap-6 xl:grid-cols-[1.45fr_0.95fr]">
                <Card>
                    <CardHeader>
                        <CardTitle>Pending Queue</CardTitle>
                        <CardDescription>
                            Default menampilkan case hasil <span className="font-medium text-foreground">mapping APPROVED</span> dengan <span className="font-medium text-foreground">case_number</span> masih kosong dan status <span className="font-medium text-foreground">bukan CLOSED</span>.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {isLoading ? <EmptyState text="Loading queue..." /> : null}
                        {error ? <EmptyState text="Failed to load queue." danger /> : null}
                        {!isLoading && !error && queue.length === 0 ? <EmptyState text="Tidak ada case yang menunggu assignment nomor." /> : null}
                        {!isLoading && !error && queue.length > 0 ? (
                            <DataTable
                                columns={columns}
                                data={queue}
                                searchPlaceholder="Search case id, user id, listing id, investigator..."
                                pagination={{ pageIndex: (filters.page ?? 1) - 1, pageSize: filters.limit ?? 10 }}
                                onPaginationChange={handlePaginationChange}
                                pageCount={pagination?.total_pages}
                                manualPagination
                                totalRows={pagination?.total}
                            />
                        ) : null}
                    </CardContent>
                </Card>

                <div className="space-y-6">
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <FileSpreadsheet className="h-5 w-5 text-primary" />
                                Bulk CSV Workflow
                            </CardTitle>
                            <CardDescription>
                                Export data antrean, isi kolom <span className="font-medium text-foreground">case_number</span>, lalu import kembali. Sistem akan memproses row valid dan menandai row gagal secara parsial.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid gap-3 rounded-3xl border border-border/70 bg-muted/20 p-4">
                                <GuideRow step="1" title="Export queue" description="Download CSV template berisi user_id dan listing_id dari antrean aktif." />
                                <GuideRow step="2" title="Fill case number" description="Isi kolom case_number tanpa mengubah header file." />
                                <GuideRow step="3" title="Import and review" description="Upload file dan cek hasil sukses/gagal per row di panel hasil import." />
                            </div>
                            <CSVUpload
                                onFileSelect={() => undefined}
                                onUpload={async (file) => {
                                    await importMutation.mutateAsync(file);
                                }}
                                disabled={importMutation.isPending}
                            />
                            <div className="rounded-2xl border border-dashed border-border/70 bg-background/60 p-4 text-sm text-muted-foreground">
                                Format CSV wajib berisi tepat header: <span className="font-mono text-foreground">user_id, listing_id, case_number</span>
                            </div>
                        </CardContent>
                    </Card>

                    {lastImport ? (
                        <Card>
                            <CardHeader>
                                <div className="flex items-start justify-between gap-3">
                                    <div>
                                        <CardTitle className="flex items-center gap-2">
                                            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                                            Import Result
                                        </CardTitle>
                                        <CardDescription>
                                            File: <span className="font-medium text-foreground">{lastImport.fileName}</span>
                                        </CardDescription>
                                    </div>
                                    {failedImportResults.length > 0 ? (
                                        <Button variant="outline" className="rounded-2xl" onClick={downloadErrorReport}>
                                            <Download className="mr-2 h-4 w-4" />
                                            Error CSV
                                        </Button>
                                    ) : null}
                                </div>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="grid gap-3 sm:grid-cols-3">
                                    <ResultPill label="Processed" value={lastImport.totalRows} />
                                    <ResultPill label="Success" value={lastImport.successCount} tone="success" />
                                    <ResultPill label="Failed" value={lastImport.failedCount} tone={lastImport.failedCount > 0 ? 'danger' : 'default'} />
                                </div>
                                <div className="max-h-80 space-y-2 overflow-y-auto pr-1">
                                    {lastImport.results.map((item, index) => (
                                        <div
                                            key={`${item.user_id}-${item.listing_id}-${index}`}
                                            className={`rounded-2xl border p-3 ${item.success ? 'border-emerald-200 bg-emerald-50/70' : 'border-rose-200 bg-rose-50/70'}`}
                                        >
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                <p className="font-mono text-xs text-muted-foreground">
                                                    {item.user_id || '-'} / {item.listing_id || '-'}
                                                </p>
                                                <Badge variant={item.success ? 'secondary' : 'destructive'}>
                                                    {item.success ? 'SUCCESS' : 'FAILED'}
                                                </Badge>
                                            </div>
                                            <p className="mt-2 text-sm font-medium">{item.case_number || '(empty case number)'}</p>
                                            <p className="mt-1 text-sm text-muted-foreground">{item.message}</p>
                                        </div>
                                    ))}
                                </div>
                            </CardContent>
                        </Card>
                    ) : null}
                </div>
            </div>
        </div>
    );
}

function MetricCard({
    title,
    value,
    description,
    icon,
    tone = 'default',
}: {
    title: string;
    value: number;
    description: string;
    icon: ReactNode;
    tone?: 'default' | 'danger';
}) {
    return (
        <Card className={tone === 'danger' ? 'border-rose-200/80' : undefined}>
            <CardContent className="flex items-start justify-between gap-4 p-5">
                <div>
                    <p className="text-sm font-medium text-muted-foreground">{title}</p>
                    <p className="mt-2 text-3xl font-semibold tracking-tight">{value}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{description}</p>
                </div>
                <div className={`rounded-2xl p-3 ${tone === 'danger' ? 'bg-rose-100 text-rose-700' : 'bg-primary/10 text-primary'}`}>
                    {icon}
                </div>
            </CardContent>
        </Card>
    );
}

function GuideRow({ step, title, description }: { step: string; title: string; description: string }) {
    return (
        <div className="flex gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
                {step}
            </div>
            <div>
                <p className="text-sm font-semibold">{title}</p>
                <p className="text-sm text-muted-foreground">{description}</p>
            </div>
        </div>
    );
}

function ResultPill({ label, value, tone = 'default' }: { label: string; value: number; tone?: 'default' | 'success' | 'danger' }) {
    const className = tone === 'success'
        ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
        : tone === 'danger'
            ? 'border-rose-200 bg-rose-50 text-rose-700'
            : 'border-border/70 bg-background';

    return (
        <div className={`rounded-2xl border p-3 ${className}`}>
            <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">{label}</p>
            <p className="mt-2 text-2xl font-semibold">{value}</p>
        </div>
    );
}

function EmptyState({ text, danger = false }: { text: string; danger?: boolean }) {
    return (
        <div className={`rounded-3xl border border-dashed p-8 text-center text-sm ${danger ? 'border-destructive/40 text-destructive' : 'border-border/70 text-muted-foreground'}`}>
            {text}
        </div>
    );
}

function StatusBadge({ status }: { status: CaseItem['status'] }) {
    if (status === 'NEW') {
        return <Badge variant="default">NEW</Badge>;
    }

    if (status === 'ON_AF_REVIEW') {
        return <Badge variant="outline">ON AF REVIEW</Badge>;
    }

    if (status === 'CLOSED') {
        return <Badge variant="secondary">CLOSED</Badge>;
    }

    return <Badge variant="secondary">{status}</Badge>;
}
