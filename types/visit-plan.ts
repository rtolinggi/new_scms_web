export type VisitType = 'HOME' | 'WORK' | 'SHOP' | 'OTHER';
export type VisitStatus = 'PLANNED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';

export interface VisitPlan {
    id: string;
    case_id: string;
    visit_type: VisitType;
    visit_date: string;
    address: string;
    status: VisitStatus;
    created_at: string;
    case_number?: string | null;
    user_id?: string | null;
    home_address?: string | null;
    report_status?: 'DRAFT' | 'SUBMITTED' | null;
    report_id?: string | null;
    investigator_id?: string | null;
    investigator_name?: string | null;
    investigator_email?: string | null;
}

export interface VisitPlanListResponse {
    success: boolean;
    message: string;
    data: VisitPlan[];
    pagination: {
        total: number;
        page: number;
        limit: number;
        total_pages: number;
    };
}

export interface VisitPlanDetailResponse {
    success: boolean;
    message: string;
    data: VisitPlan;
}

export interface CreateVisitPlanRequest {
    case_id: string;
    visit_type: VisitType;
    visit_date: string;
    address: string;
}

export interface BulkCreateVisitPlanRequest {
    case_ids: string[];
    visit_type: VisitType;
    visit_date: string;
    address?: string;
}

export interface BulkCreateVisitPlanResult {
    case_id: string;
    visit_plan_id?: string;
    address?: string;
    success: boolean;
    message?: string;
}

export interface UpdateVisitPlanRequest {
    visit_type: VisitType;
    visit_date: string;
}

export interface UpdateVisitStatusRequest {
    status: VisitStatus;
}


