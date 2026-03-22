export interface APIResponse<T> {
    success: boolean;
    message: string;
    data: T;
}

export interface Pagination {
    total: number;
    page: number;
    limit: number;
    total_pages: number;
}

export interface PaginatedData<T> {
    data: T[];
    pagination: Pagination;
}
