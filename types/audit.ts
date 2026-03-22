export interface AuditLog {
    id: string;
    user_id: string;
    action: string;
    entity_type: string;
    entity_id: string;
    details?: Record<string, unknown> | number[]; // JSON payload details
    ip_address: string;
    user_agent: string;
    created_at: string;
    user?: {
        name: string;
        email: string;
    }; // Optional populated user data if returned by API
}
