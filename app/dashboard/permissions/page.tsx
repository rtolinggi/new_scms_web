'use client';

import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { permissionService } from '@/services/permission-service';
import { roleService } from '@/services/role-service';
import { auditService } from '@/services/audit-service';
import { Permission } from '@/types/user';
import { Shield, Layers, FileLock2, UserCog } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { toast } from 'sonner';

const EMPTY_ROLES: { id: string; name: string }[] = [];

export default function PermissionsPage() {
    const queryClient = useQueryClient();
    const [selectedRoleId, setSelectedRoleId] = useState<string>('');
    const [selectedPermissionCodes, setSelectedPermissionCodes] = useState<string[]>([]);
    const [selectedGroup, setSelectedGroup] = useState<string>('all');

    const { data, isLoading, isError } = useQuery({
        queryKey: ['permissions'],
        queryFn: () => permissionService.getPermissions(),
    });

    const { data: rolesData } = useQuery({
        queryKey: ['roles'],
        queryFn: () => roleService.getRoles(),
    });
    const { data: auditLogsResponse } = useQuery({
        queryKey: ['audit-permission-events'],
        queryFn: () => auditService.getAuditLogs({ page: 1, limit: 50 }),
    });

    const assignMutation = useMutation({
        mutationFn: async ({ roleId, permissionCodes }: { roleId: string; permissionCodes: string[] }) => {
            await Promise.all(
                permissionCodes.map((permissionCode) => roleService.assignPermission(roleId, permissionCode))
            );
        },
        onSuccess: () => {
            toast.success('Permissions assigned to role successfully');
            setSelectedPermissionCodes([]);
            queryClient.invalidateQueries({ queryKey: ['role', selectedRoleId] });
            queryClient.invalidateQueries({ queryKey: ['roles'] });
        },
        onError: (error: unknown) => {
            const message =
                (error as { response?: { data?: { message?: string } } })?.response?.data?.message ||
                'Failed to assign permission';
            toast.error(message);
        },
    });

    const togglePermissionSelection = (permissionCode: string) => {
        setSelectedPermissionCodes((prev) =>
            prev.includes(permissionCode)
                ? prev.filter((code) => code !== permissionCode)
                : [...prev, permissionCode]
        );
    };

    const handleSelectAllGroup = (groupCodes: string[], isSelected: boolean) => {
        setSelectedPermissionCodes((prev) => {
            if (isSelected) {
                // Add all group codes that are not already present
                const newCodes = groupCodes.filter((code) => !prev.includes(code));
                return [...prev, ...newCodes];
            } else {
                // Remove all group codes
                return prev.filter((code) => !groupCodes.includes(code));
            }
        });
    };

    const handleBulkAssign = () => {
        if (!selectedRoleId) {
            toast.error('Select a target role first');
            return;
        }
        if (selectedPermissionCodes.length === 0) {
            toast.error('Select at least one permission');
            return;
        }
        assignMutation.mutate({ roleId: selectedRoleId, permissionCodes: selectedPermissionCodes });
    };

    const handleAssignSingle = (permissionCode: string) => {
        if (!selectedRoleId) {
            toast.error('Select a target role first');
            return;
        }
        assignMutation.mutate({ roleId: selectedRoleId, permissionCodes: [permissionCode] });
    };

    const roles = rolesData?.data ?? EMPTY_ROLES;
    const selectedRole = useMemo(
        () => roles.find((role) => role.id === selectedRoleId),
        [roles, selectedRoleId]
    );
    const recentPermissionEvents = (auditLogsResponse?.data || [])
        .filter((log) => log.action === 'PERMISSION_ASSIGNED' || log.action === 'PERMISSION_REMOVED')
        .slice(0, 8);

    if (isError) {
        return (
            <div className="p-6 text-center text-destructive bg-destructive/10 rounded-md border border-destructive/20 m-6">
                Failed to load permissions. Please check your connection or permissions.
            </div>
        );
    }

    const permissions = data?.data || [];
    const modules = new Set(permissions.map((permission) => permission.module)).size;
    const groupDefinitions = [
        {
            id: 'bi-task',
            title: 'BI Task Import',
            description: 'Permissions for BI task ingestion.',
            codes: ['bi_task.import', 'bi_task.read'],
        },
        {
            id: 'bi-task',
            title: 'BI Task Import',
            description: 'Permissions for BI task ingestion and raw data view.',
            codes: ['bi_task.import', 'bi_task.read'],
        },
        {
            id: 'case-mapping',
            title: 'Task Mapping',
            description: 'Mapping tasks to investigators and approvals.',
            codes: ['case.mapping', 'case.mapping.approve', 'case.create'],
        },
        {
            id: 'case-management',
            title: 'Case Management',
            description: 'Core case lifecycle and monitoring.',
            codes: ['case.read', 'case.update', 'case.review', 'case.close', 'case.assign-number'],
        },
        {
            id: 'visit-plans',
            title: 'Visit Plans',
            description: 'Field visit scheduling and execution.',
            codes: ['visit.create', 'visit.update', 'visit.complete', 'visit.read'],
        },
        {
            id: 'investigation',
            title: 'Investigation Reports',
            description: 'Detailed investigation reporting for investigators.',
            codes: ['investigation.read', 'investigation.create', 'investigation.update', 'investigation.submit'],
        },
        {
            id: 'lead-review',
            title: 'Lead Review',
            description: 'Quality control and approvals by Lead Security.',
            codes: ['lead_review.read', 'lead_review.review', 'investigation.approve', 'investigation.reject'],
        },
        {
            id: 'master-data',
            title: 'Master Data',
            description: 'System configuration and global lookups.',
            codes: ['master_data.read', 'master_data.manage'],
        },
        {
            id: 'reporting',
            title: 'Reporting',
            description: 'Analytics and document generation.',
            codes: ['report.generate'],
        },
        {
            id: 'administration',
            title: 'Administration',
            description: 'System-wide user, role, and audit settings.',
            codes: ['user.manage', 'audit.read'],
        },
    ];

    const groupedPermissions = groupDefinitions.map((group) => ({
        ...group,
        permissions: permissions.filter((permission) => group.codes.includes(permission.code)),
    }));
    const groupedCodes = new Set(groupDefinitions.flatMap((group) => group.codes));
    const otherPermissions = permissions.filter((permission) => !groupedCodes.has(permission.code));

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight mb-1 flex items-center">
                        <Shield className="mr-2 h-6 w-6 text-primary" />
                        Permissions Registry
                    </h2>
                    <p className="text-muted-foreground mt-1">
                        A read-only lookup table of all system actions available for role assignment.
                    </p>
                </div>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                            <Shield className="h-4 w-4" />
                            Total Permissions
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-3xl font-semibold">{permissions.length}</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                            <Layers className="h-4 w-4" />
                            Modules
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-3xl font-semibold">{modules}</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                            <FileLock2 className="h-4 w-4" />
                            Access Registry
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-sm text-muted-foreground">Read-only source of truth</p>
                    </CardContent>
                </Card>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                        <UserCog className="h-4 w-4 text-primary" />
                        Assign Permissions to Role
                    </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="grid gap-3 md:grid-cols-3">
                        <div className="md:col-span-2">
                            <Select value={selectedRoleId} onValueChange={setSelectedRoleId}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Select target role..." />
                                </SelectTrigger>
                                <SelectContent>
                                    {roles.map((role) => (
                                        <SelectItem key={role.id} value={role.id}>
                                            {role.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <Button onClick={handleBulkAssign} disabled={assignMutation.isPending}>
                            {assignMutation.isPending ? 'Assigning...' : `Assign Selected (${selectedPermissionCodes.length})`}
                        </Button>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                        <span>Target role:</span>
                        <Badge variant="secondary">{selectedRole?.name || 'Not selected'}</Badge>
                        <span>| Selected permissions: {selectedPermissionCodes.length}</span>
                    </div>
                    <div className="flex flex-col gap-2 md:flex-row md:items-center">
                        <span className="text-sm text-muted-foreground">Filter by page group:</span>
                        <Select value={selectedGroup} onValueChange={setSelectedGroup}>
                            <SelectTrigger className="md:w-72">
                                <SelectValue placeholder="All groups" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All groups</SelectItem>
                                {groupDefinitions.map((group) => (
                                    <SelectItem key={group.id} value={group.id}>
                                        {group.title}
                                    </SelectItem>
                                ))}
                                {otherPermissions.length > 0 && (
                                    <SelectItem value="other">Other</SelectItem>
                                )}
                            </SelectContent>
                        </Select>
                    </div>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Recent Permission Changes</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                    {recentPermissionEvents.length > 0 ? (
                        recentPermissionEvents.map((log) => (
                            <div key={log.id} className="flex items-start justify-between rounded-md border px-3 py-2">
                                <div>
                                    <p className="text-sm font-medium">{log.action.replaceAll('_', ' ')}</p>
                                    <p className="text-xs text-muted-foreground">
                                        {log.entity_type} • {new Date(log.created_at).toLocaleString()}
                                    </p>
                                </div>
                                <Badge variant="outline" className="font-mono text-[10px]">
                                    {(log.details as { permission?: string })?.permission || '-'}
                                </Badge>
                            </div>
                        ))
                    ) : (
                        <p className="text-sm text-muted-foreground">No recent permission changes.</p>
                    )}
                </CardContent>
            </Card>

            {isLoading ? (
                <div className="flex justify-center items-center h-32 bg-card rounded-xl border shadow-sm">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                </div>
            ) : (
                <div className="space-y-4">
                    {groupedPermissions
                        .filter((group) => selectedGroup === 'all' || selectedGroup === group.id)
                        .map((group) => (
                            <Card key={group.id}>
                                <CardHeader className="space-y-2">
                                    <CardTitle className="text-lg">{group.title}</CardTitle>
                                    <p className="text-sm text-muted-foreground">{group.description}</p>
                                    <Badge variant="secondary" className="w-fit">
                                        {group.permissions.length} permissions
                                    </Badge>
                                </CardHeader>
                                <CardContent>
                                    <PermissionTable
                                        permissions={group.permissions}
                                        selectedPermissionCodes={selectedPermissionCodes}
                                        togglePermissionSelection={togglePermissionSelection}
                                        handleSelectAll={() => {
                                            const allSelected = group.permissions.every(p => selectedPermissionCodes.includes(p.code));
                                            handleSelectAllGroup(group.permissions.map(p => p.code), !allSelected);
                                        }}
                                        handleAssignSingle={handleAssignSingle}
                                        canAssign={!!selectedRoleId}
                                        isAssigning={assignMutation.isPending}
                                    />
                                </CardContent>
                            </Card>
                        ))}

                    {(selectedGroup === 'all' || selectedGroup === 'other') && otherPermissions.length > 0 && (
                        <Card>
                            <CardHeader className="space-y-2">
                                <CardTitle className="text-lg">Other Permissions</CardTitle>
                                <p className="text-sm text-muted-foreground">Unmapped or backend-only permissions.</p>
                                <Badge variant="secondary" className="w-fit">
                                    {otherPermissions.length} permissions
                                </Badge>
                            </CardHeader>
                            <CardContent>
                                <PermissionTable
                                    permissions={otherPermissions}
                                    selectedPermissionCodes={selectedPermissionCodes}
                                    togglePermissionSelection={togglePermissionSelection}
                                    handleSelectAll={() => {
                                        const allSelected = otherPermissions.every(p => selectedPermissionCodes.includes(p.code));
                                        handleSelectAllGroup(otherPermissions.map(p => p.code), !allSelected);
                                    }}
                                    handleAssignSingle={handleAssignSingle}
                                    canAssign={!!selectedRoleId}
                                    isAssigning={assignMutation.isPending}
                                />
                            </CardContent>
                        </Card>
                    )}
                </div>
            )}
        </div>
    );
}

function PermissionTable({
    permissions,
    selectedPermissionCodes,
    togglePermissionSelection,
    handleSelectAll,
    handleAssignSingle,
    canAssign,
    isAssigning,
}: {
    permissions: Permission[];
    selectedPermissionCodes: string[];
    togglePermissionSelection: (code: string) => void;
    handleSelectAll: () => void;
    handleAssignSingle: (code: string) => void;
    canAssign: boolean;
    isAssigning: boolean;
}) {
    const allSelected = permissions.length > 0 && permissions.every(p => selectedPermissionCodes.includes(p.code));
    const someSelected = permissions.some(p => selectedPermissionCodes.includes(p.code)) && !allSelected;

    return (
        <div className="rounded-xl border bg-card shadow-sm">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead className="w-20">
                            <div className="flex items-center gap-2">
                                <input
                                    type="checkbox"
                                    className="h-4 w-4 rounded border-primary text-primary focus:ring-primary"
                                    checked={allSelected}
                                    ref={(el) => {
                                        if (el) el.indeterminate = someSelected;
                                    }}
                                    onChange={handleSelectAll}
                                />
                                <span className="text-[10px] uppercase font-bold text-muted-foreground whitespace-nowrap">All</span>
                            </div>
                        </TableHead>
                        <TableHead>Permission</TableHead>
                        <TableHead>Code</TableHead>
                        <TableHead>Description</TableHead>
                        <TableHead className="w-24">Actions</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {permissions.length === 0 && (
                        <TableRow>
                            <TableCell colSpan={5} className="text-center text-muted-foreground">
                                No permissions in this group.
                            </TableCell>
                        </TableRow>
                    )}
                    {permissions.map((permission) => (
                        <TableRow key={permission.code}>
                            <TableCell>
                                <input
                                    type="checkbox"
                                    className="h-4 w-4 rounded border-primary text-primary focus:ring-primary"
                                    checked={selectedPermissionCodes.includes(permission.code)}
                                    onChange={() => togglePermissionSelection(permission.code)}
                                />
                            </TableCell>
                            <TableCell>
                                <div className="font-medium">{permission.name}</div>
                            </TableCell>
                            <TableCell>
                                <span className="font-mono text-xs bg-muted/50 px-2 py-1 rounded">
                                    {permission.code}
                                </span>
                            </TableCell>
                            <TableCell>
                                <span className="text-muted-foreground">{permission.description || '-'}</span>
                            </TableCell>
                            <TableCell>
                                <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => handleAssignSingle(permission.code)}
                                    disabled={!canAssign || isAssigning}
                                >
                                    Assign
                                </Button>
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </div>
    );
}
