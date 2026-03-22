'use client';

import { useQuery } from '@tanstack/react-query';
import { useParams } from 'next/navigation';
import { userService } from '@/services/user-service';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ArrowLeft, Edit, Shield, Mail, Building, Clock, UserIcon } from 'lucide-react';
import Link from 'next/link';

export default function ViewUserPage() {
    const params = useParams();
    const userId = params.id as string;

    const { data: userResponse, isLoading, isError } = useQuery({
        queryKey: ['user', userId],
        queryFn: () => userService.getUserById(userId),
        enabled: !!userId,
    });

    if (isLoading) {
        return (
            <div className="flex items-center justify-center p-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
        );
    }

    if (isError || !userResponse?.data) {
        return (
            <div className="p-6 text-center text-destructive bg-destructive/10 rounded-md border border-destructive/20 m-6">
                Failed to load user details.
            </div>
        );
    }

    const user = userResponse.data;

    return (
        <div className="space-y-6 max-w-3xl mx-auto">
            <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                    <Link href="/dashboard/users">
                        <Button variant="outline" size="icon">
                            <ArrowLeft className="h-4 w-4" />
                        </Button>
                    </Link>
                    <div>
                        <h2 className="text-2xl font-bold tracking-tight">User Details</h2>
                        <p className="text-muted-foreground mt-1">
                            Viewing complete profile information for {user.name}.
                        </p>
                    </div>
                </div>
                <Link href={`/dashboard/users/${userId}/edit`}>
                    <Button>
                        <Edit className="mr-2 h-4 w-4" />
                        Edit User
                    </Button>
                </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card className="md:col-span-1 border-t-4 border-t-primary shadow-md">
                    <CardHeader className="text-center pb-2">
                        <div className="w-24 h-24 mx-auto bg-primary/10 rounded-full flex items-center justify-center mb-4">
                            <span className="text-4xl font-bold text-primary">
                                {user.name.charAt(0).toUpperCase()}
                            </span>
                        </div>
                        <CardTitle className="text-xl">{user.name}</CardTitle>
                        <CardDescription>{user.email}</CardDescription>
                        <div className="mt-4 inline-flex items-center justify-center">
                            <span className={`px-3 py-1 text-xs font-semibold rounded-full ${user.status === 'ACTIVE' ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20' : 'bg-destructive/10 text-destructive border border-destructive/20'}`}>
                                {user.status}
                            </span>
                        </div>
                    </CardHeader>
                </Card>

                <Card className="md:col-span-2 shadow-sm">
                    <CardHeader>
                        <CardTitle className="flex items-center text-lg">
                            <UserIcon className="w-5 h-5 mr-2 text-primary" />
                            Profile Information
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="bg-muted/50 p-3 rounded-lg border border-border/50">
                                <div className="text-sm text-muted-foreground flex items-center mb-1">
                                    <Mail className="w-4 h-4 mr-1.5" />
                                    Email Address
                                </div>
                                <div className="font-medium text-foreground">{user.email}</div>
                            </div>
                            <div className="bg-muted/50 p-3 rounded-lg border border-border/50">
                                <div className="text-sm text-muted-foreground flex items-center mb-1">
                                    <Building className="w-4 h-4 mr-1.5" />
                                    Region / Department
                                </div>
                                <div className="font-medium text-foreground">{user.region || '-'}</div>
                            </div>
                            <div className="bg-muted/50 p-3 rounded-lg border border-border/50">
                                <div className="text-sm text-muted-foreground flex items-center mb-1">
                                    <Clock className="w-4 h-4 mr-1.5" />
                                    Account Created
                                </div>
                                <div className="font-medium text-foreground">
                                    {user.created_at ? new Date(user.created_at).toLocaleDateString('en-US', {
                                        year: 'numeric', month: 'long', day: 'numeric'
                                    }) : '-'}
                                </div>
                            </div>
                            <div className="bg-muted/50 p-3 rounded-lg border border-border/50">
                                <div className="text-sm text-muted-foreground flex items-center mb-1">
                                    <Clock className="w-4 h-4 mr-1.5" />
                                    Last Updated
                                </div>
                                <div className="font-medium text-foreground">
                                    {user.updated_at ? new Date(user.updated_at).toLocaleDateString('en-US', {
                                        year: 'numeric', month: 'long', day: 'numeric'
                                    }) : '-'}
                                </div>
                            </div>
                        </div>

                        <div>
                            <div className="text-sm font-semibold flex items-center mb-3 text-foreground mt-4 pb-2 border-b">
                                <Shield className="w-4 h-4 mr-1.5 text-primary" />
                                Assigned Roles
                            </div>
                            {user.roles && user.roles.length > 0 ? (
                                <div className="flex flex-wrap gap-2">
                                    {user.roles.map((role, idx) => (
                                        <span key={idx} className="px-3 py-1.5 bg-sidebar-primary/10 text-sidebar-primary border border-sidebar-primary/20 text-sm font-medium rounded-md shadow-sm">
                                            {role}
                                        </span>
                                    ))}
                                </div>
                            ) : (
                                <p className="text-sm text-muted-foreground italic bg-muted/30 p-3 rounded border border-dashed">
                                    No roles assigned to this user.
                                </p>
                            )}
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
