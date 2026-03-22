'use client';

import { useQuery } from '@tanstack/react-query';
import { roleService } from '@/services/role-service';
import { Role } from '@/types/user';
import { DataTable } from '@/components/tables/data-table';
import { ColumnDef } from '@tanstack/react-table';
import { Button } from '@/components/ui/button';
import { MoreHorizontal, Eye, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function RolesPage() {
    const { data, isLoading, isError } = useQuery({
        queryKey: ['roles'],
        queryFn: () => roleService.getRoles(),
    });

    const columns: ColumnDef<Role>[] = [
        {
            accessorKey: 'name',
            header: 'Role Name',
        },
        {
            accessorKey: 'description',
            header: 'Description',
            cell: ({ row }) => {
                const description = row.original.description || '-';
                return <span>{description}</span>;
            }
        },
        {
            id: 'permissions',
            header: 'Permissions',
            cell: ({ row }) => {
                const count = row.original.permissions?.length || 0;
                return (
                    <span className="px-2 py-1 rounded-full text-xs font-medium bg-secondary text-secondary-foreground">
                        {count} assigned
                    </span>
                );
            },
        },
        {
            id: 'actions',
            header: 'Actions',
            cell: ({ row }) => {
                const role = row.original;
                return (
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0">
                                <span className="sr-only">Open menu</span>
                                <MoreHorizontal className="h-4 w-4" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem asChild className="cursor-pointer">
                                <Link href={`/dashboard/roles/${role.id}`}>
                                    <Eye className="mr-2 h-4 w-4" />
                                    View Role
                                </Link>
                            </DropdownMenuItem>
                            <DropdownMenuItem asChild className="cursor-pointer">
                                <Link href={`/dashboard/roles/${role.id}/edit`}>
                                    <ShieldCheck className="mr-2 h-4 w-4" />
                                    Manage Permissions
                                </Link>
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                );
            },
        },
    ];

    if (isError) {
        return (
            <div className="p-6 text-center text-destructive">
                Failed to load roles. Please check your connection or permissions.
            </div>
        );
    }

    const roleCount = data?.data?.length || 0;
    const totalAssignedPermissions = (data?.data || []).reduce((acc, role) => acc + (role.permissions?.length || 0), 0);

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight">Role Management</h2>
                    <p className="text-muted-foreground mt-1">
                        View role catalog and manage permission assignments for each role.
                    </p>
                </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">Total Roles</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-3xl font-semibold">{roleCount}</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">Assigned Permissions</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-3xl font-semibold">{totalAssignedPermissions}</p>
                    </CardContent>
                </Card>
            </div>

            <div className="bg-card rounded-xl border shadow-sm p-4">
                {isLoading ? (
                    <div className="flex justify-center items-center h-32">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                    </div>
                ) : (
                    <DataTable columns={columns} data={data?.data || []} searchPlaceholder="Search role name or description..." />
                )}
            </div>
        </div>
    );
}
