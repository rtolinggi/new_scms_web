'use client';

import { useRef, useState, useCallback } from 'react';
import { Upload, FileText, X, CheckCircle, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface CSVUploadProps {
    onFileSelect: (file: File) => void;
    onUpload: (file: File) => Promise<void>;
    accept?: string;
    maxSize?: number; // in MB
    disabled?: boolean;
    uploadedFileName?: string | null;
}

export function CSVUpload({
    onFileSelect,
    onUpload,
    accept = '.csv',
    maxSize = 10,
    disabled = false,
    uploadedFileName,
}: CSVUploadProps) {
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [isDragging, setIsDragging] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [isUploading, setIsUploading] = useState(false);
    const [uploadSuccess, setUploadSuccess] = useState(false);

    const validateFile = useCallback((file: File): string | null => {
        // Check file extension
        if (!file.name.toLowerCase().endsWith('.csv')) {
            return 'Only CSV files are allowed';
        }
        // Check file size
        if (file.size > maxSize * 1024 * 1024) {
            return `File size must be less than ${maxSize}MB`;
        }
        // Check MIME type (optional, but helps ensure correct file type)
        if (file.type && file.type !== 'text/csv' && file.type !== 'application/vnd.ms-excel') {
            // Allow empty type as some browsers don't set it
            if (file.type !== '') {
                return 'Invalid file type. Only CSV files are allowed.';
            }
        }
        return null;
    }, [maxSize]);

    const handleFile = useCallback((file: File) => {
        const validationError = validateFile(file);
        if (validationError) {
            setError(validationError);
            setSelectedFile(null);
            return;
        }

        setError(null);
        setSelectedFile(file);
        onFileSelect(file);
    }, [onFileSelect, validateFile]);

    const handleDragOver = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(true);
    }, []);

    const handleDragLeave = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);
    }, []);

    const handleDrop = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);

        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            handleFile(e.dataTransfer.files[0]);
        }
    }, [handleFile]);

    const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
            handleFile(e.target.files[0]);
        }
    }, [handleFile]);

    const handleUpload = async () => {
        if (!selectedFile) return;

        setIsUploading(true);
        setError(null);

        console.log('CSVUpload: Starting upload for file:', {
            name: selectedFile.name,
            size: selectedFile.size,
            type: selectedFile.type,
        });

        try {
            console.log('CSVUpload: Calling onUpload...');
            await onUpload(selectedFile);
            console.log('CSVUpload: Upload successful');
            setUploadSuccess(true);
        } catch (err: unknown) {
            console.error('CSVUpload: Upload failed:', err);
            const typedError = err as { response?: { data?: { message?: string } }; message?: string };
            setError(typedError?.response?.data?.message || typedError?.message || 'Upload failed. Please try again.');
        } finally {
            setIsUploading(false);
        }
    };

    const handleReset = () => {
        setSelectedFile(null);
        setError(null);
        setUploadSuccess(false);
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    // If already uploaded, show success state
    if (uploadedFileName) {
        return (
            <Card className="border-green-200 bg-green-50 dark:bg-green-950/20">
                <CardHeader className="pb-3">
                    <div className="flex items-center gap-3">
                        <CheckCircle className="h-6 w-6 text-green-600" />
                        <div>
                            <CardTitle className="text-lg text-green-800 dark:text-green-400">Import Successful</CardTitle>
                            <CardDescription className="text-green-600 dark:text-green-500">
                                {uploadedFileName} has been imported successfully
                            </CardDescription>
                        </div>
                    </div>
                </CardHeader>
            </Card>
        );
    }

    return (
        <Card className="w-full">
            <CardHeader>
                <CardTitle>Upload CSV File</CardTitle>
                <CardDescription>
                    Drag and drop your BI TASK CSV file or click to browse
                </CardDescription>
            </CardHeader>
            <CardContent>
                <div
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    className={cn(
                        'relative flex flex-col items-center justify-center rounded-lg border-2 border-dashed p-8 transition-colors cursor-pointer',
                        isDragging
                            ? 'border-primary bg-primary/5'
                            : 'border-muted-foreground/25 hover:border-primary/50 hover:bg-muted/50',
                        disabled && 'opacity-50 cursor-not-allowed'
                    )}
                    onClick={() => !disabled && fileInputRef.current?.click()}
                >
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept={accept}
                        onChange={handleFileInput}
                        className="hidden"
                        disabled={disabled}
                    />

                    <div className="flex flex-col items-center gap-4 text-center">
                        <div className={cn(
                            'flex h-16 w-16 items-center justify-center rounded-full',
                            isDragging ? 'bg-primary/20' : 'bg-muted'
                        )}>
                            <Upload className={cn(
                                'h-8 w-8',
                                isDragging ? 'text-primary' : 'text-muted-foreground'
                            )} />
                        </div>

                        <div>
                            <p className="text-sm font-medium">
                                {isDragging ? 'Drop file here' : 'Drop file or click to browse'}
                            </p>
                            <p className="text-xs text-muted-foreground mt-1">
                                CSV files only (max {maxSize}MB)
                            </p>
                        </div>
                    </div>
                </div>

                {selectedFile && (
                    <div className="mt-4 flex items-center justify-between rounded-lg border bg-muted/50 p-3">
                        <div className="flex items-center gap-3">
                            <FileText className="h-5 w-5 text-primary" />
                            <div>
                                <p className="text-sm font-medium">{selectedFile.name}</p>
                                <p className="text-xs text-muted-foreground">
                                    {(selectedFile.size / 1024).toFixed(2)} KB
                                </p>
                            </div>
                        </div>
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={(e) => {
                                e.stopPropagation();
                                handleReset();
                            }}
                            disabled={isUploading}
                        >
                            <X className="h-4 w-4" />
                        </Button>
                    </div>
                )}

                {error && (
                    <div className="mt-4 flex items-center gap-2 rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
                        <AlertCircle className="h-4 w-4" />
                        {error}
                    </div>
                )}

                {selectedFile && !uploadSuccess && (
                    <Button
                        className="w-full mt-4"
                        onClick={handleUpload}
                        disabled={isUploading || disabled}
                    >
                        {isUploading ? 'Uploading...' : 'Import CSV'}
                    </Button>
                )}

                {uploadSuccess && (
                    <Button
                        variant="outline"
                        className="w-full mt-4"
                        onClick={handleReset}
                    >
                        Import Another File
                    </Button>
                )}
            </CardContent>
        </Card>
    );
}
