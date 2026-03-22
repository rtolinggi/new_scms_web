'use client';

import { useAuthStore } from '@/store/auth-store';
import { ReactNode } from 'react';

interface PermissionGuardProps {
    children: ReactNode;
    permission?: string;
    role?: string;
    fallback?: ReactNode;
}

export function PermissionGuard({
    children,
    permission,
    role,
    fallback = null,
}: PermissionGuardProps) {
    const { hasPermission, hasRole } = useAuthStore();

    let hasAccess = true;

    if (permission) {
        hasAccess = hasPermission(permission);
    }

    if (role && hasAccess) {
        hasAccess = hasRole(role);
    }

    if (!hasAccess) {
        return <>{fallback}</>;
    }

    return <>{children}</>;
}
