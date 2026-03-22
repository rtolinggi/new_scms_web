import { api } from '@/lib/api';
import type {
    CaseMappingListResponse,
    CaseMappingDetailResponse,
    CreateMappingRequest,
    CreateMappingResponse,
    ApproveMappingResponse,
    RejectMappingRequest,
    CaseMappingFilters,
    AvailableTaskListResponse,
    AvailableTaskDetailResponse,
    MyMappingListResponse,
    AvailableTaskFilterOptionsResponse,
    MappingItemsEnrichedResponse,
} from '@/types/case-mapping';

export const caseMappingService = {
    getMappings: async (filters?: CaseMappingFilters): Promise<CaseMappingListResponse> => {
        const params = new URLSearchParams();

        if (filters?.page) params.append('page', filters.page.toString());
        if (filters?.limit) params.append('limit', filters.limit.toString());
        if (filters?.status) params.append('status', filters.status);

        const response = await api.get<CaseMappingListResponse>(`/case-mappings?${params.toString()}`);
        return response.data;
    },

    getMappingDetail: async (id: string): Promise<CaseMappingDetailResponse> => {
        const response = await api.get<CaseMappingDetailResponse>(`/case-mappings/${id}`);
        return response.data;
    },

    getMappingItemsEnriched: async (id: string): Promise<MappingItemsEnrichedResponse> => {
        const response = await api.get<MappingItemsEnrichedResponse>(`/case-mappings/${id}/items-enriched`);
        return response.data;
    },

    createMapping: async (payload: CreateMappingRequest): Promise<CreateMappingResponse> => {
        const response = await api.post<CreateMappingResponse>('/case-mappings', payload);
        return response.data;
    },

    approveMapping: async (id: string): Promise<ApproveMappingResponse> => {
        const response = await api.post<ApproveMappingResponse>(`/case-mappings/${id}/approve`);
        return response.data;
    },

    rejectMapping: async (id: string, payload: RejectMappingRequest): Promise<{ success: boolean; message?: string }> => {
        const response = await api.post(`/case-mappings/${id}/reject`, payload);
        return response.data;
    },

    getAvailableTasks: async (filters?: {
        page?: number;
        limit?: number;
        area?: string;
        province?: string;
        case_type?: string;
        case_level?: string;
    }): Promise<AvailableTaskListResponse> => {
        const params = new URLSearchParams();

        if (filters?.page) params.append('page', filters.page.toString());
        if (filters?.limit) params.append('limit', filters.limit.toString());
        if (filters?.area) params.append('area', filters.area);
        if (filters?.province) params.append('province', filters.province);
        if (filters?.case_type) params.append('case_type', filters.case_type);
        if (filters?.case_level) params.append('case_level', filters.case_level);

        const response = await api.get<AvailableTaskListResponse>(`/bi-tasks/available?${params.toString()}`);
        return response.data;
    },


    getAvailableTaskDetail: async (id: string): Promise<AvailableTaskDetailResponse> => {
        const response = await api.get<AvailableTaskDetailResponse>(`/bi-tasks/available/${id}`);
        return response.data;
    },

    getAvailableTaskFilterOptions: async (): Promise<AvailableTaskFilterOptionsResponse> => {
        const response = await api.get<AvailableTaskFilterOptionsResponse>('/bi-tasks/available/filter-options');
        return response.data;
    },

    getMyMappings: async (filters?: CaseMappingFilters): Promise<MyMappingListResponse> => {
        const params = new URLSearchParams();

        if (filters?.page) params.append('page', filters.page.toString());
        if (filters?.limit) params.append('limit', filters.limit.toString());
        if (filters?.status) params.append('status', filters.status);

        const response = await api.get<MyMappingListResponse>(`/case-mappings/my?${params.toString()}`);
        return response.data;
    },
};



