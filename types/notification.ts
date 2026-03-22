export type NotificationEventType =
    | 'BI_TASK_IMPORTED'
    | 'MAPPING_SUBMITTED'
    | 'MAPPING_APPROVED'
    | 'MAPPING_REJECTED'
    | 'CASE_CREATED'
    | 'CASE_ASSIGNED'
    | 'CASE_NUMBER_ASSIGNED'
    | 'VISIT_PLAN_CREATED'
    | 'VISIT_PLAN_UPDATED'
    | 'VISIT_COMPLETED'
    | 'INVESTIGATION_SUBMITTED'
    | 'LEAD_REVIEW_PASSED'
    | 'LEAD_REVIEW_RETURNED'
    | 'AF_REVIEW_COMPLETED'
    | 'CASE_CLOSED'
    | 'NOTIFICATIONS_UPDATED'
    | 'SYSTEM_ALERT'
    | string;

export interface NotificationItem {
    id: string;
    event_type: NotificationEventType;
    entity_type?: string | null;
    reference_id?: string | null;
    is_read: boolean;
    created_at: string;
    title?: string | null;
    message?: string | null;
}

export interface NotificationStreamEvent {
    type: string;
    unread_count: number;
    timestamp: string;
}

export interface NotificationListResponse {
    success: boolean;
    message: string;
    data: NotificationItem[];
    pagination: {
        total: number;
        page: number;
        limit: number;
        total_pages: number;
    };
}

export interface UnreadCountResponse {
    success: boolean;
    message: string;
    data: {
        count: number;
    };
}

export function formatNotificationMessage(item: NotificationItem) {
    if (item.title || item.message) {
        return {
            title: item.title || 'System Notification',
            message: item.message || 'System notification received.',
        };
    }

    switch (item.event_type) {
        case 'CASE_ASSIGNED':
            return {
                title: 'Case Assigned',
                message: item.reference_id
                    ? `A case with reference ${item.reference_id} has been assigned to you.`
                    : 'A new case has been assigned to you.',
            };
        case 'CASE_NUMBER_ASSIGNED':
            return {
                title: 'Case Number Assigned',
                message: 'An official case number has been assigned to your case.',
            };
        case 'MAPPING_APPROVED':
            return {
                title: 'Mapping Approved',
                message: 'Your mapping has been approved and cases are ready to proceed.',
            };
        case 'MAPPING_REJECTED':
            return {
                title: 'Mapping Returned',
                message: 'Your mapping was returned and needs revision.',
            };
        case 'VISIT_PLAN_CREATED':
            return {
                title: 'Visit Plan Created',
                message: 'A new visit plan has been created.',
            };
        case 'VISIT_PLAN_UPDATED':
            return {
                title: 'Visit Plan Updated',
                message: 'A visit plan has been updated.',
            };
        case 'VISIT_COMPLETED':
            return {
                title: 'Visit Completed',
                message: 'A visit has been completed.',
            };
        case 'INVESTIGATION_SUBMITTED':
            return {
                title: 'Investigation Submitted',
                message: 'A new investigation report is ready for review.',
            };
        case 'LEAD_REVIEW_PASSED':
            return {
                title: 'Lead Review Passed',
                message: 'A case is ready for Anti Fraud review.',
            };
        case 'LEAD_REVIEW_RETURNED':
            return {
                title: 'Review Returned',
                message: 'An investigation report was returned for revision.',
            };
        case 'AF_REVIEW_COMPLETED':
            return {
                title: 'AF Review Completed',
                message: 'Anti Fraud has completed final review for a case.',
            };
        case 'CASE_CLOSED':
            return {
                title: 'Case Closed',
                message: 'A case assigned to you has been closed.',
            };
        default:
            return {
                title: 'System Alert',
                message: 'System notification received.',
            };
    }
}

export function getNotificationHref(item: NotificationItem) {
    if (!item.reference_id) {
        return '/dashboard/notifications';
    }

    switch ((item.entity_type || '').toUpperCase()) {
        case 'CASE':
            return `/dashboard/review-history/${item.reference_id}`;
        case 'CASE_MAPPING':
            return '/dashboard/mapping-approval';
        default:
            return '/dashboard/notifications';
    }
}
