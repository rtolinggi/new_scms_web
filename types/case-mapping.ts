export type MappingStatus = "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED";

export interface CaseMappingItem {
  id: string;
  mapping_id: string;
  raw_task_id: string;
  task_id?: string;
  created_case_id?: string;
  created_at: string;
}

export interface CaseMapping {
  id: string;
  investigator_id: string;
  investigator_name?: string;
  investigator_email?: string;
  items_count?: number;
  status: MappingStatus;
  submitted_at?: string;
  reviewed_by?: string;
  reviewed_by_name?: string;
  reviewed_at?: string;
  review_remark?: string;
  created_at: string;
  items?: CaseMappingItem[];
}


export interface MappingItemEnriched {
  id: string;
  mapping_id: string;
  raw_task_id: string;
  task_id?: string;
  created_case_id?: string;
  user_id?: string;
  listing_id?: string;
  case_type?: string;
  case_label?: string;
  case_level?: string;
  home_address?: string;
  created_at: string;
}

export interface MappingItemsEnrichedResponse {
  success: boolean;
  data: MappingItemEnriched[];
  message?: string;
}

export interface CaseMappingListResponse {
  success: boolean;
  data: CaseMapping[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    total_pages: number;
  };
  message?: string;
}

export interface CaseMappingDetailResponse {
  success: boolean;
  data: CaseMapping;
  message?: string;
}

export interface CreateMappingRequest {
  task_ids: string[];
}

export interface CreateMappingResponse {
  success: boolean;
  data: {
    mapping_id: string;
    total_items: number;
  };
  message?: string;
}

export interface ApproveMappingResponse {
  success: boolean;
  data: {
    case_id: string;
    case_number: string;
  };
  message?: string;
}

export interface RejectMappingRequest {
  remark: string;
}

export interface CaseMappingFilters {
  page?: number;
  limit?: number;
  status?: MappingStatus;
}

// ✨ NEW - Available Task for Mapping (Investigator view)
export interface AvailableTask {
  id: string;
  raw_id: string;
  case_number?: string | null;
  case_type: string;
  case_label: string;
  case_level: string;
  case_source: string;
  province: string;
  city: string;
  district: string;
  user_id: string;
  listing_id: string;
  home_address: string;
  ktp_address?: string;
  work_address?: string;
  mobile: string;
  shop_status: string;
  sales_status: string;
  if_sales_violation: boolean;
  if_pos_violation: boolean;
  need_statement_letter?: boolean;
  need_work_place_check?: boolean;
  need_home_address_check?: boolean;
  need_pos_check?: boolean;
  need_ktp_dukcapil_check?: boolean;
  case_description?: string;
  case_objective?: string;
  // Fields from bi_tasks_raw (may be present in extended responses)
  area?: string;
  pro_name?: string;
  case_creator?: string;
  creator_dept?: string;
  create_week?: string;
  create_date?: string;
  shopidlimit?: string;
  salesidlimit?: string;
  shopidlist?: string;
  salesidlist?: string;
  import_batch?: string;
  import_date?: string;
  lead_security_name?: string;
  created_at: string;
  is_mapped?: boolean;
}

export interface AvailableTaskListResponse {
  success: boolean;
  message?: string;
  data: AvailableTask[]; // Array langsung, bukan nested
  pagination?: {
    total: number;
    page: number;
    limit: number;
    total_pages: number;
  };
}

// ✨ NEW - My Mapping (Investigator's own mappings)
export interface MyMapping extends CaseMapping {
  items_count: number;
  created_cases_count?: number;
}

export interface MyMappingListResponse {
  success: boolean;
  data: MyMapping[]; // Array langsung, bukan nested
  pagination: {
    total: number;
    page: number;
    limit: number;
    total_pages: number;
  };
  message?: string;
}

export interface AvailableTaskDetailResponse {
  success: boolean;
  message?: string;
  data: AvailableTask;
}


export interface AvailableTaskFilterOptions {
  areas: string[];
  case_types: string[];
  case_levels: string[];
}

export interface AvailableTaskFilterOptionsResponse {
  success: boolean;
  message?: string;
  data: AvailableTaskFilterOptions;
}
