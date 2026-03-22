import { api } from '@/lib/api';
import type {
    BulkCreateVisitPlanRequest,
    BulkCreateVisitPlanResult,
    CreateVisitPlanRequest,
    UpdateVisitPlanRequest,
    UpdateVisitStatusRequest,
    VisitPlanDetailResponse,
    VisitPlanListResponse,
    VisitStatus,
} from '@/types/visit-plan';

export interface VisitPlanFilters {
    page?: number;
    limit?: number;
    case_id?: string;
    status?: VisitStatus;
    visit_date?: string;
    investigator_id?: string;
}

export const visitPlanService = {
    getVisitPlans: async (filters?: VisitPlanFilters): Promise<VisitPlanListResponse> => {
        const params = new URLSearchParams();
        if (filters?.page) params.append('page', filters.page.toString());
        if (filters?.limit) params.append('limit', filters.limit.toString());
        if (filters?.case_id) params.append('case_id', filters.case_id);
        if (filters?.status) params.append('status', filters.status);
        if (filters?.visit_date) params.append('visit_date', filters.visit_date);
        if (filters?.investigator_id) params.append('investigator_id', filters.investigator_id);

        const response = await api.get<VisitPlanListResponse>(`/visit-plans?${params.toString()}`);
        return response.data;
    },

    getVisitPlanById: async (id: string): Promise<VisitPlanDetailResponse> => {
        const response = await api.get<VisitPlanDetailResponse>(`/visit-plans/${id}`);
        return response.data;
    },

    createVisitPlan: async (payload: CreateVisitPlanRequest): Promise<{ success: boolean; message?: string; data?: { visit_plan_id: string } }> => {
        const response = await api.post('/visit-plans', payload);
        return response.data;
    },

    createVisitPlansBulk: async (payload: BulkCreateVisitPlanRequest): Promise<{ success: boolean; message?: string; data?: { results: BulkCreateVisitPlanResult[] } }> => {
        const response = await api.post('/visit-plans/bulk', payload);
        return response.data;
    },

    updateVisitPlan: async (id: string, payload: UpdateVisitPlanRequest): Promise<{ success: boolean; message?: string }> => {
        const response = await api.patch(`/visit-plans/${id}`, payload);
        return response.data;
    },

    updateVisitStatus: async (id: string, payload: UpdateVisitStatusRequest): Promise<{ success: boolean; message?: string }> => {
        const response = await api.patch(`/visit-plans/${id}/status`, payload);
        return response.data;
    },
};



