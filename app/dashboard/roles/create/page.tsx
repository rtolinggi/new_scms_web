'use client';

import Link from 'next/link';
import { ArrowLeft, Info } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

export default function CreateRolePage() {
    return (
        <div className="space-y-6 max-w-3xl mx-auto">
            <div className="flex items-center space-x-4">
                <Link href="/dashboard/roles">
                    <Button variant="outline" size="icon">
                        <ArrowLeft className="h-4 w-4" />
                    </Button>
                </Link>
                <div>
                    <h2 className="text-2xl font-bold tracking-tight">Create Role</h2>
                    <p className="text-muted-foreground mt-1">
                        Role creation is controlled by backend policy.
                    </p>
                </div>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Info className="h-4 w-4 text-primary" />
                        Not Available in Current API
                    </CardTitle>
                    <CardDescription>
                        The current backend only supports listing roles, viewing role detail, and assigning permissions to existing roles.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3 text-sm text-muted-foreground">
                    <p>
                        To manage access today, use <span className="font-semibold text-foreground">Role Management</span> and
                        <span className="font-semibold text-foreground"> Permission Management</span> pages to assign permissions.
                    </p>
                    <Link href="/dashboard/roles">
                        <Button>Go to Role Management</Button>
                    </Link>
                </CardContent>
            </Card>
        </div>
    );
}
