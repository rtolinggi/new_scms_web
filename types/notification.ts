export type NotificationType =
    | 'NEW_CASE_ASSIGNED'
    | 'CASE_NUMBER_ASSIGNED'
    | 'CASE_MAPPING_APPROVED'
    | 'CASE_MAPPING_REJECTED'
    | 'SYSTEM_ALERT';

export interface NotificationItem {
    id: string;
    event_type: NotificationType;
    reference_id?: string | null;
    is_read: boolean;
    created_at: string;
    title?: string;
    message?: string;
}

export function formatNotificationMessage(item: NotificationItem) {
    switch (item.event_type) {
        case 'NEW_CASE_ASSIGNED':
            return {
                title: 'New Case Assigned',
                message: item.reference_id
                    ? `Case ${item.reference_id} assigned to you for investigation.`
                    : 'A new case was assigned to you.',
            };
        case 'CASE_NUMBER_ASSIGNED':
            return {
                title: 'Case Number Assigned',
                message: item.reference_id
                    ? `Case number assigned for case ${item.reference_id}.`
                    : 'Case number assigned.',
            };
        case 'CASE_MAPPING_APPROVED':
            return {
                title: 'Mapping Approved',
                message: item.reference_id
                    ? `Mapping ${item.reference_id} approved by Lead Security.`
                    : 'Mapping approved.',
            };
        case 'CASE_MAPPING_REJECTED':
            return {
                title: 'Mapping Rejected',
                message: item.reference_id
                    ? `Mapping ${item.reference_id} rejected.`
                    : 'Mapping rejected.',
            };
        default:
            return {
                title: item.title || 'System Alert',
                message: item.message || 'System notification received.',
            };
    }
}
