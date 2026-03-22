import { api } from '@/lib/api';
import type {
    AssignCaseNumberImportResponse,
    AssignCaseNumberRequest,
    CaseDetailResponse,
    CaseListResponse,
    CaseStatus,
} from '@/types/case';

export interface CaseFilters {
    page?: number;
    limit?: number;
    status?: CaseStatus;
    investigator_id?: string;
    ready_for_report?: boolean;
    without_visit?: boolean;
    without_case_number?: boolean;
    from_approved_mapping?: boolean;
    exclude_closed?: boolean;
}

export const caseService = {
    getCases: async (filters?: CaseFilters): Promise<CaseListResponse> => {
        const params = new URLSearchParams();

        if (filters?.page) params.append('page', filters.page.toString());
        if (filters?.limit) params.append('limit', filters.limit.toString());
        if (filters?.status) params.append('status', filters.status);
        if (filters?.investigator_id) params.append('investigator_id', filters.investigator_id);
        if (filters?.ready_for_report) params.append('ready_for_report', 'true');
        if (filters?.without_visit) params.append('without_visit', 'true');
        if (filters?.without_case_number) params.append('without_case_number', 'true');
        if (filters?.from_approved_mapping) params.append('from_approved_mapping', 'true');
        if (filters?.exclude_closed) params.append('exclude_closed', 'true');

        const queryString = params.toString();
        const response = await api.get<CaseListResponse>(queryString ? `/cases?${queryString}` : '/cases');
        return response.data;
    },

    getCaseById: async (id: string): Promise<CaseDetailResponse> => {
        const response = await api.get<CaseDetailResponse>(`/cases/${id}`);
        return response.data;
    },

    assignCaseNumber: async (id: string, payload: AssignCaseNumberRequest): Promise<{ success: boolean; message?: string }> => {
        const response = await api.post(`/cases/${id}/assign-case-number`, payload);
        return response.data;
    },

    importAssignCaseNumbers: async (file: File): Promise<AssignCaseNumberImportResponse> => {
        const formData = new FormData();
        formData.append('file', file);

        const response = await api.post<AssignCaseNumberImportResponse>('/cases/assign-case-number/import', formData, {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
        });
        return response.data;
    },
};
