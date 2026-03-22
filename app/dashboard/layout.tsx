import { ProtectedRoute } from '@/components/auth/protected-route';
import { DashboardAccessGuard } from '@/components/auth/dashboard-access-guard';
import { DashboardLayout } from '@/components/layout/dashboard-layout';

export default function DashboardRootLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <ProtectedRoute>
            <DashboardLayout>
                <DashboardAccessGuard>{children}</DashboardAccessGuard>
            </DashboardLayout>
        </ProtectedRoute>
    );
}
