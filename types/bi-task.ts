export interface ImportBITaskResponse {
    success: boolean;
    data: {
        batch_id: string;
        total_rows: number;
        skipped_rows?: number;
        skip_reasons?: Record<string, number>;
    };
    message?: string;
}
