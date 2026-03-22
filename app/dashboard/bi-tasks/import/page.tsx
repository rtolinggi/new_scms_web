'use client';

import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import { FileText, CheckCircle, AlertCircle, Download } from 'lucide-react';
import { useRouter } from 'next/navigation';

import { biTaskService } from '@/services/bi-task-service';
import { CSVUpload } from '@/components/csv-upload';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useAuthStore } from '@/store/auth-store';

export default function BITaskImportPage() {
    const router = useRouter();
    const { isAuthenticated, accessToken } = useAuthStore();
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [importResult, setImportResult] = useState<{
        batchId: string;
        totalRows: number;
        skippedRows?: number;
        skipReasons?: Record<string, number>;
    } | null>(null);

    const importMutation = useMutation({
        mutationFn: async (file: File) => {
            // Check authentication before upload
            if (!isAuthenticated || !accessToken) {
                toast.error('Session expired. Please login again.');
                router.push('/login');
                throw new Error('Not authenticated');
            }
            
            const response = await biTaskService.importTasks(file);
            return response;
        },
        onSuccess: (data) => {
            if (data.success) {
                setImportResult({
                    batchId: data.data.batch_id,
                    totalRows: data.data.total_rows,
                    skippedRows: data.data.skipped_rows || 0,
                    skipReasons: data.data.skip_reasons || {},
                });
                
                // Show success toast with duplicate info
                const skippedCount = data.data.skipped_rows || 0;
                if (skippedCount > 0) {
                    const reasons = Object.entries(data.data.skip_reasons || {})
                        .map(([key, value]) => `${value} ${key.replace(/_/g, ' ')}`)
                        .join(', ');
                    toast.success(
                        `Imported ${data.data.total_rows} tasks. ${skippedCount} duplicates skipped (${reasons})`
                    );
                } else {
                    toast.success(`Successfully imported ${data.data.total_rows} tasks!`);
                }
                setSelectedFile(null);
            } else {
                toast.error(data.message || 'Import failed');
            }
        },
        onError: (error: unknown) => {
            console.error('Import error:', error);
            
            let message = 'Failed to import. Please try again.';
            
            // Check if we have a network error
            const typedError = error as { response?: { status?: number; data?: { message?: string } }; message?: string };
            if (!typedError?.response) {
                message = 'Network error. Please check your connection and try again.';
            } else if (typedError.response.status === 400) {
                const errorMsg = typedError.response.data?.message;
                message = errorMsg || 'Invalid request. Please check your CSV file format.';
            } else if (typedError.response.status === 401) {
                message = 'Unauthorized. Please login again.';
            } else if (typedError.response.status === 403) {
                message = 'You do not have permission to import BI tasks.';
            } else if (typedError.response.status === 500) {
                message = 'Server error. Please try again later.';
            } else if (typedError?.message && typedError.message !== 'Request failed with status code 400') {
                message = typedError.message;
            }
            
            toast.error(message);
        },
    });

    const handleFileSelect = (file: File) => {
        setSelectedFile(file);
        setImportResult(null);
    };

    const handleUpload = async (file: File) => {
        await importMutation.mutateAsync(file);
    };

    const handleDownloadTemplate = () => {
        const headers = [
            'area',
            'pro_name',
            'case_creator',
            'creator_dept',
            'create_week',
            'create_date',
            'case_source',
            'province',
            'city',
            'district',
            'user_id',
            'listing_id',
            'shopidlimit',
            'salesidlimit',
            'shopidlist',
            'salesidlist',
            'shop_status',
            'sales_status',
            'case_type',
            'case_label',
            'case_level',
            'case_number',
            'case_description',
            'case_objective',
            'if_sales_violation',
            'if_pos_violation',
            'need_statement_letter',
            'need_work_place_check',
            'need_home_address_check',
            'need_pos_check',
            'need_ktp_dukcapil_check',
            'ktp_address',
            'home_address',
            'work_address',
            'mobile',
        ];

        const exampleRow = [
            'Jakarta',
            'DKI Jakarta',
            'John Doe',
            'BI Team',
            '2024-01-01',
            '2024-01-15',
            'Direct Report',
            'DKI Jakarta',
            'Jakarta Selatan',
            'Kebayoran Baru',
            'USER123',
            'LISTING456',
            'SHOP789',
            'SALES012',
            'shop1;shop2',
            'sales1;sales2',
            'ACTIVE',
            'ACTIVE',
            'FRAUD',
            'LABEL_A',
            'HIGH',
            'CASE-2024-001',
            'Investigation description here',
            'Investigation objective here',
            'true',
            'false',
            'true',
            'true',
            'true',
            'true',
            'false',
            'Jl. KTP No. 123',
            'Jl. Home No. 456',
            'Jl. Work No. 789',
            '081234567890',
        ];

        const csvContent = [
            headers.join(','),
            exampleRow.join(','),
        ].join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', 'bi_task_template.csv');
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        toast.success('Template downloaded successfully!');
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-start">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Import BI Tasks</h1>
                    <p className="text-muted-foreground mt-2">
                        Upload CSV files to import investigation tasks from the BI team
                    </p>
                </div>
                <Button
                    variant="outline"
                    onClick={handleDownloadTemplate}
                    className="gap-2"
                >
                    <Download className="h-4 w-4" />
                    Download Template
                </Button>
            </div>

            <Alert>
                <FileText className="h-4 w-4" />
                <AlertDescription>
                    The CSV file should contain normalized BI task data. Each row will be imported as a separate task.
                </AlertDescription>
            </Alert>

                        {importResult && (
                <Card className="border-green-200 bg-green-50 dark:bg-green-950/20">
                    <CardHeader>
                        <div className="flex items-center gap-3">
                            <CheckCircle className="h-6 w-6 text-green-600" />
                            <div>
                                <CardTitle className="text-lg text-green-800 dark:text-green-400">
                                    Import Completed Successfully
                                </CardTitle>
                                <CardDescription className="text-green-600 dark:text-green-500">
                                    Batch ID: {importResult.batchId}
                                </CardDescription>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                            <div className="rounded-lg bg-white dark:bg-card p-4 border">
                                <p className="text-sm text-muted-foreground">Total Rows Imported</p>
                                <p className="text-2xl font-bold text-green-600">{importResult.totalRows}</p>
                            </div>
                            <div className="rounded-lg bg-white dark:bg-card p-4 border">
                                <p className="text-sm text-muted-foreground">Skipped (Duplicates)</p>
                                <p className="text-2xl font-bold text-amber-600">{importResult.skippedRows || 0}</p>
                            </div>
                            <div className="rounded-lg bg-white dark:bg-card p-4 border">
                                <p className="text-sm text-muted-foreground">Batch ID</p>
                                <p className="text-sm font-mono text-muted-foreground truncate">
                                    {importResult.batchId}
                                </p>
                            </div>
                            <div className="rounded-lg bg-white dark:bg-card p-4 border">
                                <p className="text-sm text-muted-foreground">Status</p>
                                <p className="text-sm font-semibold text-green-600">Completed</p>
                            </div>
                        </div>

                        {importResult.skippedRows && importResult.skippedRows > 0 && (
                            <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 dark:bg-amber-950/20 p-4">
                                <div className="flex items-start gap-3">
                                    <AlertCircle className="h-5 w-5 text-amber-600 mt-0.5" />
                                    <div className="flex-1">
                                        <h4 className="text-sm font-semibold text-amber-800 dark:text-amber-400">
                                            Duplicate Rows Skipped
                                        </h4>
                                        <p className="text-sm text-amber-700 dark:text-amber-500 mt-1">
                                            The following rows were skipped due to duplicate data:
                                        </p>
                                        <ul className="mt-2 space-y-1">
                                            {Object.entries(importResult.skipReasons || {}).map(([reason, count]) => (
                                                <li key={reason} className="text-sm text-amber-700 dark:text-amber-500">
                                                    <span className="font-semibold">{count}</span> rows - {reason.replace(/_/g, ' ')}
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                </div>
                            </div>
                        )}
                    </CardContent>
                </Card>
            )}

            <div className="grid gap-6 md:grid-cols-2">
                <CSVUpload
                    onFileSelect={handleFileSelect}
                    onUpload={handleUpload}
                    disabled={importMutation.isPending}
                    uploadedFileName={importResult ? selectedFile?.name || 'Imported' : null}
                />

                <Card>
                    <CardHeader>
                        <CardTitle>Import Guidelines</CardTitle>
                        <CardDescription>
                            Follow these guidelines for successful imports
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="space-y-3">
                            <GuidelineItem
                                step={1}
                                title="Download Template"
                                description="Download the CSV template to ensure correct format and column structure"
                            />
                            <GuidelineItem
                                step={2}
                                title="Prepare CSV File"
                                description="Fill in the template with your BI task data. Keep the header row unchanged"
                            />
                            <GuidelineItem
                                step={3}
                                title="Upload File"
                                description="Drag and drop or browse to select your CSV file (max 10MB)"
                            />
                            <GuidelineItem
                                step={4}
                                title="Review & Import"
                                description="Click the import button and wait for the system to process your file"
                            />
                            <GuidelineItem
                                step={5}
                                title="Confirmation"
                                description="You'll receive a confirmation with the batch ID and total rows imported"
                            />
                        </div>

                        <div className="pt-4 border-t">
                            <h4 className="text-sm font-semibold mb-2">Required CSV Columns (35 columns):</h4>
                            <ul className="text-xs text-muted-foreground space-y-1">
                                <li>• area, pro_name, case_creator, creator_dept</li>
                                <li>• create_week, create_date, case_source</li>
                                <li>• province, city, district</li>
                                <li>• user_id, listing_id, shopidlimit, salesidlimit</li>
                                <li>• shopidlist, salesidlist</li>
                                <li>• shop_status, sales_status</li>
                                <li>• case_type, case_label, case_level, case_number</li>
                                <li>• case_description, case_objective</li>
                                <li>• if_sales_violation, if_pos_violation</li>
                                <li>• need_statement_letter, need_work_place_check</li>
                                <li>• need_home_address_check, need_pos_check, need_ktp_dukcapil_check</li>
                                <li>• ktp_address, home_address, work_address, mobile</li>
                            </ul>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}

function GuidelineItem({ step, title, description }: { step: number; title: string; description: string }) {
    return (
        <div className="flex gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-bold">
                {step}
            </div>
            <div>
                <h4 className="text-sm font-semibold">{title}</h4>
                <p className="text-sm text-muted-foreground">{description}</p>
            </div>
        </div>
    );
}
