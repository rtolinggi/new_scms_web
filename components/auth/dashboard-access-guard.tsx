'use client';

import { ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { useAuthStore } from '@/store/auth-store';
import { dashboardAccessRules } from '@/lib/dashboard-access';

interface DashboardAccessGuardProps {
    children: ReactNode;
}

export function DashboardAccessGuard({ children }: DashboardAccessGuardProps) {
    const pathname = usePathname();
    const { hasPermission, hasRole } = useAuthStore();

    const matchingRule = dashboardAccessRules.find((rule) => {
        if (rule.match === 'exact') {
            return pathname === rule.path;
        }
        return pathname === rule.path || pathname.startsWith(`${rule.path}/`);
    });

    if (!matchingRule) {
        return (
            <div className="p-6">
                <h1 className="text-2xl font-semibold">Page not available</h1>
                <p className="mt-2 text-muted-foreground">
                    This route is not part of the current SCMS frontend module.
                </p>
            </div>
        );
    }

    const hasPermissionAccess =
        !matchingRule.permissions || matchingRule.permissions.some((permission) => hasPermission(permission));
    const hasRoleAccess = !matchingRule.roles || matchingRule.roles.some((role) => hasRole(role));

    if (!hasPermissionAccess || !hasRoleAccess) {
        return (
            <div className="p-6">
                <h1 className="text-2xl font-semibold">Access denied</h1>
                <p className="mt-2 text-muted-foreground">
                    You do not have permission to access this page.
                </p>
            </div>
        );
    }

    return <>{children}</>;
}
