'use client';

import { useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import Link from 'next/link';
import { ArrowLeft, CheckCircle2, ShieldCheck } from 'lucide-react';

import { roleService } from '@/services/role-service';
import { permissionService } from '@/services/permission-service';
import { auditService } from '@/services/audit-service';
import { Permission } from '@/types/user';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';

const EMPTY_PERMISSIONS: Permission[] = [];

export default function EditRolePage() {
    const params = useParams();
    const queryClient = useQueryClient();
    const roleId = params.id as string;
    const [selectedPermissions, setSelectedPermissions] = useState<string[]>([]);

    const { data: roleResponse, isLoading: isRoleLoading, isError: roleError } = useQuery({
        queryKey: ['role', roleId],
        queryFn: () => roleService.getRoleById(roleId),
        enabled: !!roleId,
    });

    const { data: permissionsResponse, isLoading: isPermissionsLoading, isError: permissionsError } = useQuery({
        queryKey: ['permissions'],
        queryFn: () => permissionService.getPermissions(),
    });
    const { data: auditLogsResponse } = useQuery({
        queryKey: ['audit-role-permissions', roleId],
        queryFn: () => auditService.getAuditLogs({ page: 1, limit: 50 }),
        enabled: !!roleId,
    });

    const role = roleResponse?.data;
    const allPermissions = permissionsResponse?.data ?? EMPTY_PERMISSIONS;

    const assignedPermissionCodes = useMemo(
        () => new Set(role?.permissions?.map((permission) => permission.code) || []),
        [role?.permissions]
    );

    const availablePermissions = useMemo(
        () => allPermissions.filter((permission) => !assignedPermissionCodes.has(permission.code)),
        [allPermissions, assignedPermissionCodes]
    );

    const groupedPermissions = useMemo(() => {
        return availablePermissions.reduce((acc, permission) => {
            const moduleName = permission.module || 'general';
            acc[moduleName] = acc[moduleName] || [];
            acc[moduleName].push(permission);
            return acc;
        }, {} as Record<string, Permission[]>);
    }, [availablePermissions]);

    const assignMutation = useMutation({
        mutationFn: async (permissionCodes: string[]) => {
            await Promise.all(
                permissionCodes.map((permissionCode) => roleService.assignPermission(roleId, permissionCode))
            );
        },
        onSuccess: () => {
            toast.success('Permissions assigned successfully');
            setSelectedPermissions([]);
            queryClient.invalidateQueries({ queryKey: ['role', roleId] });
            queryClient.invalidateQueries({ queryKey: ['roles'] });
        },
        onError: (error: unknown) => {
            const message =
                (error as { response?: { data?: { message?: string } } })?.response?.data?.message ||
                'Failed to assign permissions';
            toast.error(message);
        },
    });
    const removeMutation = useMutation({
        mutationFn: async (permissionCode: string) => {
            await roleService.removePermission(roleId, permissionCode);
        },
        onSuccess: () => {
            toast.success('Permission removed successfully');
            queryClient.invalidateQueries({ queryKey: ['role', roleId] });
            queryClient.invalidateQueries({ queryKey: ['roles'] });
            queryClient.invalidateQueries({ queryKey: ['audit-role-permissions', roleId] });
        },
        onError: (error: unknown) => {
            const message =
                (error as { response?: { data?: { message?: string } } })?.response?.data?.message ||
                'Failed to remove permission';
            toast.error(message);
        },
    });

    const togglePermission = (permissionCode: string) => {
        setSelectedPermissions((prev) =>
            prev.includes(permissionCode)
                ? prev.filter((code) => code !== permissionCode)
                : [...prev, permissionCode]
        );
    };

    const handleSelectAllAvailable = () => {
        const allAvailableCodes = availablePermissions.map((permission) => permission.code);
        if (selectedPermissions.length === allAvailableCodes.length) {
            setSelectedPermissions([]);
        } else {
            setSelectedPermissions(allAvailableCodes);
        }
    };

    const handleAssign = () => {
        if (selectedPermissions.length === 0) {
            toast.error('Select at least one permission to assign');
            return;
        }
        assignMutation.mutate(selectedPermissions);
    };
    const permissionAuditTrail = (auditLogsResponse?.data || [])
        .filter((log) => log.entity_type === 'ROLE' && log.entity_id === roleId)
        .filter((log) => log.action === 'PERMISSION_ASSIGNED' || log.action === 'PERMISSION_REMOVED')
        .slice(0, 10);

    if (isRoleLoading || isPermissionsLoading) {
        return (
            <div className="flex items-center justify-center p-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
        );
    }

    if (roleError || permissionsError || !role) {
        return (
            <div className="p-6 text-center text-destructive bg-destructive/10 rounded-md border border-destructive/20">
                Failed to load role permission management page.
            </div>
        );
    }

    return (
        <div className="space-y-6 max-w-6xl mx-auto">
            <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                    <Link href={`/dashboard/roles/${roleId}`}>
                        <Button variant="outline" size="icon">
                            <ArrowLeft className="h-4 w-4" />
                        </Button>
                    </Link>
                    <div>
                        <h2 className="text-2xl font-bold tracking-tight">Manage Role Permissions</h2>
                        <p className="text-muted-foreground mt-1">
                            Assign permission codes to <span className="font-semibold text-foreground">{role.name}</span>.
                        </p>
                    </div>
                </div>
                <Button
                    onClick={handleAssign}
                    disabled={assignMutation.isPending || removeMutation.isPending || selectedPermissions.length === 0}
                    className="gap-2"
                >
                    <ShieldCheck className="h-4 w-4" />
                    {assignMutation.isPending ? 'Assigning...' : `Assign Selected (${selectedPermissions.length})`}
                </Button>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">Assigned Permissions</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-3xl font-semibold">{role.permissions?.length || 0}</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">Available to Assign</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-3xl font-semibold">{availablePermissions.length}</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">Selected</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-3xl font-semibold">{selectedPermissions.length}</p>
                    </CardContent>
                </Card>
            </div>

            <Card>
                <CardHeader>
                    <div className="flex items-center justify-between">
                        <div>
                            <CardTitle>Available Permissions</CardTitle>
                            <CardDescription>Select one or more permissions and assign them to this role.</CardDescription>
                        </div>
                        <Button variant="outline" onClick={handleSelectAllAvailable} disabled={availablePermissions.length === 0}>
                            {selectedPermissions.length === availablePermissions.length ? 'Clear Selection' : 'Select All'}
                        </Button>
                    </div>
                </CardHeader>
                <CardContent className="space-y-4">
                    {availablePermissions.length === 0 ? (
                        <div className="rounded-lg border border-dashed p-8 text-center">
                            <CheckCircle2 className="h-10 w-10 text-emerald-500 mx-auto mb-2" />
                            <p className="text-sm text-muted-foreground">All permissions already assigned to this role.</p>
                        </div>
                    ) : (
                        Object.entries(groupedPermissions).map(([moduleName, permissions]) => (
                            <div key={moduleName} className="rounded-lg border">
                                <div className="px-4 py-3 border-b bg-muted/40">
                                    <h4 className="font-semibold capitalize">{moduleName}</h4>
                                </div>
                                <div className="divide-y">
                                    {permissions.map((permission) => (
                                        <div key={permission.id} className="flex items-start gap-3 px-4 py-3">
                                            <Checkbox
                                                checked={selectedPermissions.includes(permission.code)}
                                                onCheckedChange={() => togglePermission(permission.code)}
                                            />
                                            <div className="flex-1">
                                                <div className="flex items-center gap-2">
                                                    <p className="font-medium">{permission.name}</p>
                                                    <Badge variant="outline" className="font-mono text-[10px]">{permission.code}</Badge>
                                                </div>
                                                <p className="text-xs text-muted-foreground mt-1">
                                                    {permission.description || 'No description'}
                                                </p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ))
                    )}
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Currently Assigned</CardTitle>
                    <CardDescription>Existing permission set on this role.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-2">
                    {role.permissions?.length ? (
                        role.permissions.map((permission) => (
                            <div key={permission.id} className="flex items-center justify-between rounded-md border px-3 py-2">
                                <span className="text-sm">{permission.name}</span>
                                <div className="flex items-center gap-2">
                                    <Badge variant="secondary" className="font-mono text-[10px]">
                                        {permission.code}
                                    </Badge>
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={() => removeMutation.mutate(permission.code)}
                                        disabled={removeMutation.isPending || assignMutation.isPending}
                                    >
                                        Remove
                                    </Button>
                                </div>
                            </div>
                        ))
                    ) : (
                        <p className="text-sm text-muted-foreground">No permissions assigned.</p>
                    )}
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Permission Audit Trail</CardTitle>
                    <CardDescription>Latest assign and remove actions for this role.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-2">
                    {permissionAuditTrail.length > 0 ? (
                        permissionAuditTrail.map((log) => (
                            <div key={log.id} className="flex items-start justify-between rounded-md border px-3 py-2">
                                <div>
                                    <p className="text-sm font-medium">{log.action.replaceAll('_', ' ')}</p>
                                    <p className="text-xs text-muted-foreground">
                                        {log.user?.name || log.user_id || 'System'} • {new Date(log.created_at).toLocaleString()}
                                    </p>
                                </div>
                                <Badge variant="outline" className="font-mono text-[10px]">
                                    {(log.details as { permission?: string })?.permission || '-'}
                                </Badge>
                            </div>
                        ))
                    ) : (
                        <p className="text-sm text-muted-foreground">No permission assignment history found.</p>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
