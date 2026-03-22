export type CaseStatus =
    | 'NEW'
    | 'INVESTIGATION'
    | 'ON_LEAD_REVIEW'
    | 'RETURNED_TO_INVESTIGATOR'
    | 'ON_AF_REVIEW'
    | 'CLOSED';

export type VisitStatusSummary = 'PLANNED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
export type ReportStatusSummary = 'DRAFT' | 'SUBMITTED';

export interface CaseItem {
    id: string;
    task_id: string;
    case_number?: string | null;
    user_id?: string | null;
    listing_id?: string | null;
    home_address?: string | null;
    status: CaseStatus;
    assigned_investigator?: string | null;
    investigator_name?: string | null;
    investigator_email?: string | null;
    created_by?: string | null;
    case_start_date?: string | null;
    case_end_date?: string | null;
    created_at: string;
    closed_at?: string | null;
    latest_visit_status?: VisitStatusSummary | null;
    has_completed_visit?: boolean;
    report_status?: ReportStatusSummary | null;
    report_id?: string | null;
    latest_return_remark?: string | null;
}

export interface CaseListResponse {
    success: boolean;
    message: string;
    data: CaseItem[];
    pagination: {
        total: number;
        page: number;
        limit: number;
        total_pages: number;
    };
}

export interface CaseDetailResponse {
    success: boolean;
    message: string;
    data: CaseItem;
}

export interface AssignCaseNumberRequest {
    case_number: string;
}

export interface AssignCaseNumberImportResult {
    user_id: string;
    listing_id: string;
    case_number: string;
    success: boolean;
    message: string;
}

export interface AssignCaseNumberImportResponse {
    success: boolean;
    message: string;
    data: {
        total_rows: number;
        success_count: number;
        failed_count: number;
        results: AssignCaseNumberImportResult[];
    };
}
