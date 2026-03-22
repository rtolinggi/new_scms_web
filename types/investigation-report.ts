export type ReportStatus = 'DRAFT' | 'SUBMITTED';

export interface MasterDataItem {
    id: string;
    code: string;
    name: string;
    description?: string;
}

export interface MasterDataResponse {
    home_visit_results: MasterDataItem[];
    overall_results: MasterDataItem[];
}

export interface InvestigationReport {
    id: string;
    case_id: string;
    investigator_id: string;
    status: ReportStatus;

    // Customer visit findings
    customer_contactable?: boolean | null;
    customer_present?: boolean | null;
    customer_address_valid?: boolean | null;
    customer_working?: boolean | null;
    customer_work_address_valid?: boolean | null;

    // Product verification
    get_new_product?: boolean | null;
    customer_show_product?: boolean | null;
    product_same?: boolean | null;

    // Financial findings
    dp_paid?: boolean | null;
    pay_extra?: boolean | null;

    // Third-party / intermediary
    intermediator_involved?: boolean | null;
    info_belong_customer?: boolean | null;
    customer_commit_loan?: boolean | null;

    // Emergency contact results
    ec1_contactable?: boolean | null;
    ec1_result?: string | null;
    ec2_contactable?: boolean | null;
    ec2_result?: string | null;

    // Narrative statements
    customer_statement?: string | null;
    sc_statement?: string | null;
    promotor_statement?: string | null;
    other_statement?: string | null;
    report_description?: string | null;
    evidence_url?: string | null;

    // Master data references
    home_visit_result_id?: string | null;
    home_visit_result?: string | null;
    overall_result_id?: string | null;
    overall_result?: string | null;

    remark?: string | null;
    submitted_at?: string | null;
    updated_at: string;
    created_at: string;

    // Enriched join fields
    case_number?: string | null;
    investigator_name?: string | null;
}

export interface CreateInvestigationReportRequest {
    case_id: string;

    customer_contactable?: boolean | null;
    customer_present?: boolean | null;
    customer_address_valid?: boolean | null;
    customer_working?: boolean | null;
    customer_work_address_valid?: boolean | null;

    get_new_product?: boolean | null;
    customer_show_product?: boolean | null;
    product_same?: boolean | null;

    dp_paid?: boolean | null;
    pay_extra?: boolean | null;

    intermediator_involved?: boolean | null;
    info_belong_customer?: boolean | null;
    customer_commit_loan?: boolean | null;

    ec1_contactable?: boolean | null;
    ec1_result?: string | null;
    ec2_contactable?: boolean | null;
    ec2_result?: string | null;

    customer_statement?: string | null;
    sc_statement?: string | null;
    promotor_statement?: string | null;
    other_statement?: string | null;
    report_description?: string | null;
    evidence_url?: string | null;

    home_visit_result_id?: string | null;
    overall_result_id?: string | null;

    remark?: string | null;
}

export type UpdateInvestigationReportRequest = CreateInvestigationReportRequest;

export interface InvestigationReportListResponse {
    success: boolean;
    message?: string;
    data: InvestigationReport[];
    pagination: {
        total: number;
        page: number;
        limit: number;
        total_pages: number;
    };
}

export interface InvestigationReportDetailResponse {
    success: boolean;
    message?: string;
    data: InvestigationReport;
}

export interface InvestigationReportFilters {
    page?: number;
    limit?: number;
    case_id?: string;
    status?: ReportStatus;
    investigator_id?: string;
}


