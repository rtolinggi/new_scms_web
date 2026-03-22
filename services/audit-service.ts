import { api } from '@/lib/api';
import { AuditLog } from '@/types/audit';
import { APIResponse } from '@/types/api';

interface FetchAuditLogsParams {
    page?: number;
    limit?: number;
    search?: string;
    action?: string;
    entity_type?: string;
    startDate?: string;
    endDate?: string;
}

export interface PaginatedResponse<T> {
    data: T[];
    total: number;
    page: number;
    limit: number;
    total_pages: number;
}

export const auditService = {
    getAuditLogs: async (params?: FetchAuditLogsParams): Promise<PaginatedResponse<AuditLog>> => {
        const response = await api.get<APIResponse<PaginatedResponse<AuditLog>>>('/audit-logs', { params });
        return response.data.data;
    },
};
