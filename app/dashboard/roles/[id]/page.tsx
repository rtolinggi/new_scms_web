'use client';

import { useQuery } from '@tanstack/react-query';
import { useParams } from 'next/navigation';
import { roleService } from '@/services/role-service';
import { Permission } from '@/types/user';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ArrowLeft, Edit, Shield, CheckCircle2 } from 'lucide-react';
import Link from 'next/link';

export default function ViewRolePage() {
    const params = useParams();
    const roleId = params.id as string;

    const { data: roleResponse, isLoading: isRoleLoading, isError: isRoleError } = useQuery({
        queryKey: ['role', roleId],
        queryFn: () => roleService.getRoleById(roleId),
        enabled: !!roleId,
    });

    if (isRoleLoading) {
        return (
            <div className="flex items-center justify-center p-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
        );
    }

    if (isRoleError || !roleResponse?.data) {
        return (
            <div className="p-6 text-center text-destructive bg-destructive/10 rounded-md border border-destructive/20 m-6">
                Failed to load role details.
            </div>
        );
    }

    const role = roleResponse.data;

    // Group permissions by module to display them nicely
    const groupedPermissions = role.permissions?.reduce((acc, p, index) => {
        const moduleName = p.module || 'General';
        acc[moduleName] = acc[moduleName] || [];
        acc[moduleName].push({ ...p, key: String(p.id ?? `perm-${index}`) });
        return acc;
    }, {} as Record<string, (Permission & { key: string })[]>) || {};

    return (
        <div className="space-y-6 max-w-4xl mx-auto">
            <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                    <Link href="/dashboard/roles">
                        <Button variant="outline" size="icon">
                            <ArrowLeft className="h-4 w-4" />
                        </Button>
                    </Link>
                    <div>
                        <h2 className="text-2xl font-bold tracking-tight">Role Details</h2>
                        <p className="text-muted-foreground mt-1">
                            Viewing configuration and permissions for {role.name}.
                        </p>
                    </div>
                </div>
                <Link href={`/dashboard/roles/${roleId}/edit`}>
                    <Button>
                        <Edit className="mr-2 h-4 w-4" />
                        Edit Role
                    </Button>
                </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card className="md:col-span-1 shadow-sm h-min">
                    <CardHeader className="bg-muted/30 border-b">
                        <div className="flex items-center space-x-2 mb-2">
                            <Shield className="h-6 w-6 text-primary" />
                            <CardTitle className="text-xl">{role.name}</CardTitle>
                        </div>
                    </CardHeader>
                    <CardContent className="pt-6">
                        <div className="space-y-4">
                            <div>
                                <h4 className="text-sm font-semibold text-muted-foreground mb-1">Description</h4>
                                <p className="text-sm text-foreground">
                                    {role.description || <span className="italic text-muted-foreground">No description provided.</span>}
                                </p>
                            </div>
                            <div>
                                <h4 className="text-sm font-semibold text-muted-foreground mb-1">Total Permissions</h4>
                                <div className="inline-flex items-center justify-center px-3 py-1 bg-primary/10 text-primary rounded-full text-sm font-medium border border-primary/20">
                                    {role.permissions?.length || 0} Assigned
                                </div>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card className="md:col-span-2 shadow-sm">
                    <CardHeader>
                        <CardTitle className="flex items-center text-lg">
                            <Shield className="w-5 h-5 mr-2 text-primary" />
                            Assigned Permissions
                        </CardTitle>
                        <CardDescription>
                            The list of actions this role is authorized to perform, grouped by module.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        {Object.keys(groupedPermissions).length > 0 ? (
                            <div className="space-y-6">
                                {Object.entries(groupedPermissions).map(([module, perms]) => (
                                    <div key={module} className="border rounded-lg overflow-hidden">
                                        <div className="bg-muted/50 px-4 py-2 border-b">
                                            <h4 className="font-semibold text-sm capitalize">{module} Module</h4>
                                        </div>
                                        <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                                            {perms.map((p) => (
                                                <div key={p.key} className="flex items-start space-x-2 border border-border/50 p-2 rounded bg-card hover:bg-muted/20 transition-colors">
                                                    <CheckCircle2 className="h-4 w-4 text-emerald-500 mt-0.5 shrink-0" />
                                                    <div>
                                                        <p className="text-sm font-medium leading-none">{p.name}</p>
                                                        {p.description && (
                                                            <p className="text-xs text-muted-foreground mt-1 line-clamp-2" title={p.description}>
                                                                {p.description}
                                                            </p>
                                                        )}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="text-center py-12 border-2 border-dashed rounded-lg bg-muted/10">
                                <Shield className="h-10 w-10 text-muted-foreground mx-auto mb-3 opacity-50" />
                                <h3 className="text-lg font-medium text-foreground">No Permissions Found</h3>
                                <p className="text-sm text-muted-foreground mt-1">This role currently has no permissions assigned to it.</p>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
