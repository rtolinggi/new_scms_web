import { api } from '@/lib/api';
import type { ImportBITaskResponse } from '@/types/bi-task';

export const biTaskService = {
    /**
     * Import BI Tasks from CSV file
     */
    importTasks: async (file: File): Promise<ImportBITaskResponse> => {
        const formData = new FormData();
        formData.append('file', file, file.name);

        const response = await api.post<ImportBITaskResponse>('/bi-tasks/import', formData);
        return response.data;
    },
};
