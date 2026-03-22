import { User } from './user';

export interface LoginResponse {
    success: boolean;
    message: string;
    data: {
        access_token: string;
        refresh_token: string;
        user: User;
        roles: string[];
        permissions: string[];
    };
}

export interface ActiveSession {
    id: string;
    user_id: string;
    device_info: string;
    ip_address: string;
    is_active: boolean;
    created_at: string;
    expires_at: string;
}
