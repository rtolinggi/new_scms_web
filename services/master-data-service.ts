import { api } from '@/lib/api';
import type {
  ApiItemResponse,
  ApiListResponse,
  CaseResult,
  EvidenceCheck,
  HomeVisitResult,
  MasterResultPayload,
  OverallResult,
  RecommendActionPOS,
  RecommendActionSC,
  RecommendCollectionAction,
  RiskCategory,
  RiskCategoryPayload,
  RiskDetailCategory,
  RiskDetailPayload,
} from '@/types/master-data';

export const masterDataService = {
  listHomeVisitResults: async (): Promise<ApiListResponse<HomeVisitResult>> => {
    const res = await api.get<ApiListResponse<HomeVisitResult>>('/master-data/home-visit-results');
    return res.data;
  },
  createHomeVisitResult: async (payload: MasterResultPayload): Promise<ApiItemResponse<HomeVisitResult>> => {
    const res = await api.post<ApiItemResponse<HomeVisitResult>>('/master-data/home-visit-results', payload);
    return res.data;
  },
  updateHomeVisitResult: async (id: string, payload: MasterResultPayload): Promise<ApiItemResponse<HomeVisitResult>> => {
    const res = await api.put<ApiItemResponse<HomeVisitResult>>(`/master-data/home-visit-results/${id}`, payload);
    return res.data;
  },
  deleteHomeVisitResult: async (id: string): Promise<{ success: boolean; message?: string }> => {
    const res = await api.delete(`/master-data/home-visit-results/${id}`);
    return res.data;
  },

  listOverallResults: async (): Promise<ApiListResponse<OverallResult>> => {
    const res = await api.get<ApiListResponse<OverallResult>>('/master-data/overall-results');
    return res.data;
  },
  createOverallResult: async (payload: MasterResultPayload): Promise<ApiItemResponse<OverallResult>> => {
    const res = await api.post<ApiItemResponse<OverallResult>>('/master-data/overall-results', payload);
    return res.data;
  },
  updateOverallResult: async (id: string, payload: MasterResultPayload): Promise<ApiItemResponse<OverallResult>> => {
    const res = await api.put<ApiItemResponse<OverallResult>>(`/master-data/overall-results/${id}`, payload);
    return res.data;
  },
  deleteOverallResult: async (id: string): Promise<{ success: boolean; message?: string }> => {
    const res = await api.delete(`/master-data/overall-results/${id}`);
    return res.data;
  },

  listRiskCategories: async (): Promise<ApiListResponse<RiskCategory>> => {
    const res = await api.get<ApiListResponse<RiskCategory>>('/master-data/risk-categories');
    return res.data;
  },
  createRiskCategory: async (payload: RiskCategoryPayload): Promise<ApiItemResponse<RiskCategory>> => {
    const res = await api.post<ApiItemResponse<RiskCategory>>('/master-data/risk-categories', payload);
    return res.data;
  },
  updateRiskCategory: async (id: string, payload: RiskCategoryPayload): Promise<ApiItemResponse<RiskCategory>> => {
    const res = await api.put<ApiItemResponse<RiskCategory>>(`/master-data/risk-categories/${id}`, payload);
    return res.data;
  },
  deleteRiskCategory: async (id: string): Promise<{ success: boolean; message?: string }> => {
    const res = await api.delete(`/master-data/risk-categories/${id}`);
    return res.data;
  },

  listRiskDetailCategories: async (riskCategoryId?: string): Promise<ApiListResponse<RiskDetailCategory>> => {
    const endpoint = riskCategoryId
      ? `/master-data/risk-detail-categories?risk_category_id=${riskCategoryId}`
      : '/master-data/risk-detail-categories';
    const res = await api.get<ApiListResponse<RiskDetailCategory>>(endpoint);
    return res.data;
  },
  createRiskDetailCategory: async (payload: RiskDetailPayload): Promise<ApiItemResponse<RiskDetailCategory>> => {
    const res = await api.post<ApiItemResponse<RiskDetailCategory>>('/master-data/risk-detail-categories', payload);
    return res.data;
  },
  updateRiskDetailCategory: async (id: string, payload: RiskDetailPayload): Promise<ApiItemResponse<RiskDetailCategory>> => {
    const res = await api.put<ApiItemResponse<RiskDetailCategory>>(`/master-data/risk-detail-categories/${id}`, payload);
    return res.data;
  },
  deleteRiskDetailCategory: async (id: string): Promise<{ success: boolean; message?: string }> => {
    const res = await api.delete(`/master-data/risk-detail-categories/${id}`);
    return res.data;
  },

  listRecommendActionSC: async (): Promise<ApiListResponse<RecommendActionSC>> => {
    const res = await api.get<ApiListResponse<RecommendActionSC>>('/master-data/recommend-action-sc');
    return res.data;
  },
  createRecommendActionSC: async (payload: MasterResultPayload): Promise<ApiItemResponse<RecommendActionSC>> => {
    const res = await api.post<ApiItemResponse<RecommendActionSC>>('/master-data/recommend-action-sc', payload);
    return res.data;
  },
  updateRecommendActionSC: async (id: string, payload: MasterResultPayload): Promise<ApiItemResponse<RecommendActionSC>> => {
    const res = await api.put<ApiItemResponse<RecommendActionSC>>(`/master-data/recommend-action-sc/${id}`, payload);
    return res.data;
  },
  deleteRecommendActionSC: async (id: string): Promise<{ success: boolean; message?: string }> => {
    const res = await api.delete(`/master-data/recommend-action-sc/${id}`);
    return res.data;
  },

  listRecommendActionPOS: async (): Promise<ApiListResponse<RecommendActionPOS>> => {
    const res = await api.get<ApiListResponse<RecommendActionPOS>>('/master-data/recommend-action-pos');
    return res.data;
  },
  createRecommendActionPOS: async (payload: MasterResultPayload): Promise<ApiItemResponse<RecommendActionPOS>> => {
    const res = await api.post<ApiItemResponse<RecommendActionPOS>>('/master-data/recommend-action-pos', payload);
    return res.data;
  },
  updateRecommendActionPOS: async (id: string, payload: MasterResultPayload): Promise<ApiItemResponse<RecommendActionPOS>> => {
    const res = await api.put<ApiItemResponse<RecommendActionPOS>>(`/master-data/recommend-action-pos/${id}`, payload);
    return res.data;
  },
  deleteRecommendActionPOS: async (id: string): Promise<{ success: boolean; message?: string }> => {
    const res = await api.delete(`/master-data/recommend-action-pos/${id}`);
    return res.data;
  },

  listRecommendCollectionActions: async (): Promise<ApiListResponse<RecommendCollectionAction>> => {
    const res = await api.get<ApiListResponse<RecommendCollectionAction>>('/master-data/recommend-collection-actions');
    return res.data;
  },
  createRecommendCollectionAction: async (payload: MasterResultPayload): Promise<ApiItemResponse<RecommendCollectionAction>> => {
    const res = await api.post<ApiItemResponse<RecommendCollectionAction>>('/master-data/recommend-collection-actions', payload);
    return res.data;
  },
  updateRecommendCollectionAction: async (id: string, payload: MasterResultPayload): Promise<ApiItemResponse<RecommendCollectionAction>> => {
    const res = await api.put<ApiItemResponse<RecommendCollectionAction>>(`/master-data/recommend-collection-actions/${id}`, payload);
    return res.data;
  },
  deleteRecommendCollectionAction: async (id: string): Promise<{ success: boolean; message?: string }> => {
    const res = await api.delete(`/master-data/recommend-collection-actions/${id}`);
    return res.data;
  },

  listEvidenceChecks: async (): Promise<ApiListResponse<EvidenceCheck>> => {
    const res = await api.get<ApiListResponse<EvidenceCheck>>('/master-data/evidence-checks');
    return res.data;
  },
  createEvidenceCheck: async (payload: MasterResultPayload): Promise<ApiItemResponse<EvidenceCheck>> => {
    const res = await api.post<ApiItemResponse<EvidenceCheck>>('/master-data/evidence-checks', payload);
    return res.data;
  },
  updateEvidenceCheck: async (id: string, payload: MasterResultPayload): Promise<ApiItemResponse<EvidenceCheck>> => {
    const res = await api.put<ApiItemResponse<EvidenceCheck>>(`/master-data/evidence-checks/${id}`, payload);
    return res.data;
  },
  deleteEvidenceCheck: async (id: string): Promise<{ success: boolean; message?: string }> => {
    const res = await api.delete(`/master-data/evidence-checks/${id}`);
    return res.data;
  },

  listCaseResults: async (): Promise<ApiListResponse<CaseResult>> => {
    const res = await api.get<ApiListResponse<CaseResult>>('/master-data/case-results');
    return res.data;
  },
  createCaseResult: async (payload: MasterResultPayload): Promise<ApiItemResponse<CaseResult>> => {
    const res = await api.post<ApiItemResponse<CaseResult>>('/master-data/case-results', payload);
    return res.data;
  },
  updateCaseResult: async (id: string, payload: MasterResultPayload): Promise<ApiItemResponse<CaseResult>> => {
    const res = await api.put<ApiItemResponse<CaseResult>>(`/master-data/case-results/${id}`, payload);
    return res.data;
  },
  deleteCaseResult: async (id: string): Promise<{ success: boolean; message?: string }> => {
    const res = await api.delete(`/master-data/case-results/${id}`);
    return res.data;
  },
};



