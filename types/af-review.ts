import type { APIResponse, Pagination } from '@/types/api';

export type AFFinalResult = 'FRAUD_CONFIRMED' | 'VIOLATION_CONFIRMED' | 'NO_VIOLATION' | 'INSUFFICIENT_EVIDENCE';

export interface AFReviewQueueItem {
  case_id: string;
  case_number?: string | null;
  user_id?: string | null;
  status: string;
  investigator_name?: string | null;
  lead_reviewer_name?: string | null;
  report_submitted_at?: string | null;
  lead_reviewed_at?: string | null;
}

export interface AFCaseSummary {
  case_id: string;
  case_number?: string | null;
  status: string;
  investigator_id?: string | null;
  investigator_name?: string | null;
  investigator_email?: string | null;
  user_id?: string | null;
  listing_id?: string | null;
  case_type?: string | null;
  case_label?: string | null;
  case_level?: string | null;
  case_source?: string | null;
}

export interface AFReviewRecord {
  id: string;
  case_id: string;
  review_date: string;
  reviewer_id: string;
  risk_category_id: string;
  risk_detail_category_id: string;
  final_result: AFFinalResult;
  remark: string;
  created_at: string;
}

export interface AFTimelineItem {
  id: string;
  event_type: string;
  description: string;
  created_at: string;
  created_by?: string | null;
  actor_name?: string | null;
}

export interface AFReviewDetail {
  case_id: string;
  case_summary: AFCaseSummary | null;
  investigation_report: Record<string, unknown> | null;
  lead_review: Record<string, unknown> | null;
  case_timeline: AFTimelineItem[];
  existing_af_review: AFReviewRecord | null;
}

export interface SubmitAFReviewRequest {
  case_id: string;
  risk_category_id: string;
  risk_detail_category_id: string;
  final_result: AFFinalResult;
  remark: string;
}

export type AFReviewQueueResponse = APIResponse<AFReviewQueueItem[]> & {
  pagination: Pagination;
};

export type AFReviewDetailResponse = APIResponse<AFReviewDetail>;

