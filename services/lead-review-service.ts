import { api } from '@/lib/api';
import type { APIResponse, Pagination } from '@/types/api';

export interface LeadReviewListItem {
    id: string;
    case_number: string | null;
    status: string;
    customer_name: string | null;
    product_name: string | null;
    investigator_name: string | null;
    report_submitted_at: string;
}

export interface InvestigationCaseInformation {
    [key: string]: string | number | boolean | null;
}

export interface InvestigationCaseReport {
    [key: string]: string | number | boolean | null;
}

export interface InvestigatorProfile {
    id: string;
    name: string;
    email?: string | null;
    employee_id?: string | null;
    region?: string | null;
    active_visit_plans?: number;
    completed_visit_plans?: number;
    cancelled_visit_plans?: number;
}

export interface VisitMilestone {
    step: string;
    label: string;
    time?: string | null;
}

export interface VisitTimelineItem {
    id: string;
    visit_type?: string | null;
    visit_date?: string | null;
    address?: string | null;
    status?: string | null;
    created_at?: string | null;
    days_since_case_created?: number;
    milestones?: VisitMilestone[];
}

export interface CaseTimelineItem {
    id: string;
    event_type: string;
    description: string;
    created_at: string;
    created_by?: string | null;
    actor_name?: string | null;
}

export interface LeadReviewDetail {
    case_id: string;
    case_information: InvestigationCaseInformation | null;
    case_report: InvestigationCaseReport | null;
    investigator: InvestigatorProfile | null;
    visit_timeline: VisitTimelineItem[];
    case_timeline: CaseTimelineItem[];
}

export interface SubmitLeadReviewRequest {
    case_id: string;
    fraud: boolean;
    sc_violation: boolean;
    pos_violation: boolean;
    case_result?: string;
    case_result_detail?: string;
    case_summary: string;
    recommend_action_sc?: string;
    recommend_action_pos?: string;
    recommend_special_investigation: boolean;
    recommend_collection_action?: string;
    evidence_check?: string;
    review_result: 'APPROVED' | 'RETURNED_TO_INVESTIGATOR';
    remark: string;
}

export type LeadReviewQueueResponse = APIResponse<{
    data: LeadReviewListItem[];
    pagination: Pagination;
}>;

export type LeadReviewDetailResponse = APIResponse<LeadReviewDetail>;

export const leadReviewService = {
    getQueue: async (page = 1, limit = 10): Promise<LeadReviewQueueResponse> => {
        const response = await api.get<LeadReviewQueueResponse>(`/lead-reviews?page=${page}&limit=${limit}`);
        return response.data;
    },

    getDetail: async (caseId: string): Promise<LeadReviewDetailResponse> => {
        const response = await api.get<LeadReviewDetailResponse>(`/lead-reviews/${caseId}`);
        return response.data;
    },

    submitReview: async (payload: SubmitLeadReviewRequest): Promise<APIResponse<null>> => {
        const response = await api.post<APIResponse<null>>('/lead-reviews', payload);
        return response.data;
    },
};
