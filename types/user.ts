export interface User {
    id: string;
    name: string;
    email: string;
    phone_number?: string;
    department?: string;
    region?: string;
    status: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';
    roles: string[];
    permissions?: string[];
    created_at?: string;
    updated_at?: string;
}

export interface Permission {
    id: string;
    name: string;
    code: string;
    module: string;
    description?: string;
}

export interface Role {
    id: string;
    name: string;
    description?: string;
    permissions?: Permission[];
}
