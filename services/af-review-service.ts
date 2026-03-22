import { api } from '@/lib/api';
import type {
  AFReviewDetailResponse,
  AFReviewQueueResponse,
  SubmitAFReviewRequest,
} from '@/types/af-review';

export const afReviewService = {
  getQueue: async (page = 1, limit = 10, status = 'ON_AF_REVIEW'): Promise<AFReviewQueueResponse> => {
    const response = await api.get<AFReviewQueueResponse>(`/af-reviews?page=${page}&limit=${limit}&status=${status}`);
    return response.data;
  },

  getDetail: async (caseId: string): Promise<AFReviewDetailResponse> => {
    const response = await api.get<AFReviewDetailResponse>(`/af-reviews/${caseId}`);
    return response.data;
  },

  submitFinalDecision: async (payload: SubmitAFReviewRequest): Promise<{ success: boolean; message?: string }> => {
    const response = await api.post('/af-reviews', payload);
    return response.data;
  },
};
