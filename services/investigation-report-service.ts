import { api } from '@/lib/api';
import type {
    CreateInvestigationReportRequest,
    UpdateInvestigationReportRequest,
    InvestigationReportListResponse,
    InvestigationReportDetailResponse,
    InvestigationReportFilters,
    MasterDataResponse,
} from '@/types/investigation-report';

export const investigationReportService = {
    /**
     * GET /investigation-reports/master-data
     * Returns home_visit_results and overall_results for form dropdowns.
     */
    getMasterData: async (): Promise<{ success: boolean; data: MasterDataResponse }> => {
        const response = await api.get('/investigation-reports/master-data');
        return response.data;
    },

    /**
     * GET /investigation-reports
     * Returns a paginated list of investigation reports.
     */
    getReports: async (filters?: InvestigationReportFilters): Promise<InvestigationReportListResponse> => {
        const params = new URLSearchParams();
        if (filters?.page) params.append('page', filters.page.toString());
        if (filters?.limit) params.append('limit', filters.limit.toString());
        if (filters?.case_id) params.append('case_id', filters.case_id);
        if (filters?.status) params.append('status', filters.status);
        if (filters?.investigator_id) params.append('investigator_id', filters.investigator_id);

        const response = await api.get<InvestigationReportListResponse>(
            `/investigation-reports?${params.toString()}`,
        );
        return response.data;
    },

    /**
     * GET /investigation-reports/:id
     * Returns a single report by its UUID.
     */
    getReportById: async (id: string): Promise<InvestigationReportDetailResponse> => {
        const response = await api.get<InvestigationReportDetailResponse>(
            `/investigation-reports/${id}`,
        );
        return response.data;
    },

    /**
     * GET /investigation-reports/case/:case_id
     * Returns the report linked to a specific case UUID.
     */
    getReportByCaseId: async (caseId: string): Promise<InvestigationReportDetailResponse> => {
        const response = await api.get<InvestigationReportDetailResponse>(
            `/investigation-reports/case/${caseId}`,
        );
        return response.data;
    },

    /**
     * POST /investigation-reports
     * Create a new draft investigation report.
     */
    createReport: async (
        payload: CreateInvestigationReportRequest,
    ): Promise<{ success: boolean; message?: string; data?: { report_id: string } }> => {
        const response = await api.post('/investigation-reports', payload);
        return response.data;
    },

    /**
     * PUT /investigation-reports/:id
     * Update a draft investigation report (full replace of editable fields).
     */
    updateReport: async (
        id: string,
        payload: UpdateInvestigationReportRequest,
    ): Promise<{ success: boolean; message?: string }> => {
        const response = await api.put(`/investigation-reports/${id}`, payload);
        return response.data;
    },

    /**
     * POST /investigation-reports/:id/submit
     * Submit a completed report for Lead Security review.
     * Transitions the case status from INVESTIGATION → ON_LEAD_REVIEW.
     */
    submitReport: async (
        id: string,
    ): Promise<{ success: boolean; message?: string }> => {
        const response = await api.post(`/investigation-reports/${id}/submit`);
        return response.data;
    },
};
