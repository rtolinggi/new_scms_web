export interface HomeVisitResult {
  id: string;
  code: string;
  name: string;
  description: string;
  is_active: boolean;
  created_at: string;
}

export interface OverallResult {
  id: string;
  code: string;
  name: string;
  description: string;
  is_active: boolean;
  created_at: string;
}

export interface RiskCategory {
  id: string;
  code: string;
  name: string;
  created_at: string;
}

export interface RiskDetailCategory {
  id: string;
  risk_category_id: string;
  risk_category_name?: string;
  code: string;
  name: string;
  created_at: string;
}

export interface RecommendActionSC {
  id: string;
  code: string;
  name: string;
  description: string;
  is_active: boolean;
  created_at: string;
}

export interface RecommendActionPOS {
  id: string;
  code: string;
  name: string;
  description: string;
  is_active: boolean;
  created_at: string;
}

export interface RecommendCollectionAction {
  id: string;
  code: string;
  name: string;
  description: string;
  is_active: boolean;
  created_at: string;
}

export interface EvidenceCheck {
  id: string;
  code: string;
  name: string;
  description: string;
  is_active: boolean;
  created_at: string;
}


export interface CaseResult {
  id: string;
  code: string;
  name: string;
  description: string;
  is_active: boolean;
  created_at: string;
}
export interface ApiListResponse<T> {
  success: boolean;
  message?: string;
  data: T[];
}

export interface ApiItemResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

export interface MasterResultPayload {
  code: string;
  name: string;
  description: string;
  is_active: boolean;
}

export interface RiskCategoryPayload {
  code: string;
  name: string;
}

export interface RiskDetailPayload {
  risk_category_id: string;
  code: string;
  name: string;
}

