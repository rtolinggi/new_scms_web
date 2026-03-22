'use client';

import { useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { userService } from '@/services/user-service';

import { Button } from '@/components/ui/button';
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
    FormDescription,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';

const updateUserSchema = z.object({
    name: z.string().min(2, 'Name must be at least 2 characters'),
    email: z.string().email('Invalid email address'),
    region: z.string().min(2, 'Department/Region is required'),
    status: z.enum(['ACTIVE', 'INACTIVE']),
    roles: z.array(z.string()),
});

type UpdateUserValues = z.infer<typeof updateUserSchema>;

export default function EditUserPage() {
    const router = useRouter();
    const params = useParams();
    const queryClient = useQueryClient();
    const userId = params.id as string;

    const { data: userResponse, isLoading: isUserLoading } = useQuery({
        queryKey: ['user', userId],
        queryFn: () => userService.getUserById(userId),
        enabled: !!userId,
    });

    const { data: rolesResponse } = useQuery({
        queryKey: ['roles'],
        queryFn: () => userService.getRoles(),
    });

    const form = useForm<UpdateUserValues>({
        resolver: zodResolver(updateUserSchema),
        defaultValues: {
            name: '',
            email: '',
            region: '',
            status: 'ACTIVE',
            roles: [],
        },
    });

    useEffect(() => {
        if (userResponse?.data) {
            const user = userResponse.data;
            form.reset({
                name: user.name,
                email: user.email,
                region: user.region || '',
                status: user.status === 'ACTIVE' ? 'ACTIVE' : 'INACTIVE',
                roles: user.roles || [],
            });
        }
    }, [userResponse, form]);

    const mutation = useMutation({
        mutationFn: async (values: UpdateUserValues) => {
            // Update base profile (Name & Region)
            await userService.updateUser(userId, { name: values.name, region: values.region });

            // Assign roles
            await userService.assignRoles(userId, values.roles);

            // Update status
            await userService.updateStatus(userId, values.status);

            return true;
        },
        onSuccess: () => {
            toast.success('User updated successfully');
            queryClient.invalidateQueries({ queryKey: ['users'] });
            queryClient.invalidateQueries({ queryKey: ['user', userId] });
            router.push(`/dashboard/users/${userId}`);
        },
        onError: (error: unknown) => {
            const message =
                (error as { response?: { data?: { message?: string } } })?.response?.data?.message ||
                'Failed to update user';
            toast.error(message);
        },
    });

    function onSubmit(values: UpdateUserValues) {
        mutation.mutate(values);
    }

    if (isUserLoading) {
        return (
            <div className="flex items-center justify-center p-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
        );
    }

    return (
        <div className="space-y-6 max-w-2xl mx-auto">
            <div className="flex items-center space-x-4">
                <Link href={`/dashboard/users/${userId}`}>
                    <Button variant="outline" size="icon">
                        <ArrowLeft className="h-4 w-4" />
                    </Button>
                </Link>
                <div>
                    <h2 className="text-2xl font-bold tracking-tight">Edit User</h2>
                    <p className="text-muted-foreground mt-1">
                        Update user profile and status.
                    </p>
                </div>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>User Profile</CardTitle>
                </CardHeader>
                <CardContent>
                    <Form {...form}>
                        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                            <FormField
                                control={form.control}
                                name="name"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Full Name</FormLabel>
                                        <FormControl>
                                            <Input placeholder="John Doe" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="email"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Email Address</FormLabel>
                                        <FormControl>
                                            <Input disabled type="email" placeholder="john.doe@example.com" {...field} />
                                        </FormControl>
                                        <FormDescription>Email address cannot be changed.</FormDescription>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="region"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Department / Region</FormLabel>
                                        <FormControl>
                                            <Input placeholder="Security" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="status"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Account Status</FormLabel>
                                        <FormControl>
                                            <select
                                                className="flex h-9 w-full items-center justify-between rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                                                {...field}
                                            >
                                                <option className="bg-background text-foreground" value="ACTIVE">ACTIVE</option>
                                                <option className="bg-background text-foreground" value="INACTIVE">INACTIVE</option>
                                            </select>
                                        </FormControl>
                                        <FormDescription>
                                            Inactive users cannot log into the system.
                                        </FormDescription>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="roles"
                                render={() => (
                                    <FormItem>
                                        <div className="mb-4">
                                            <FormLabel className="text-base">Assigned Roles</FormLabel>
                                            <FormDescription>
                                                Select the roles that apply to this user.
                                            </FormDescription>
                                        </div>
                                        <div className="grid grid-cols-2 gap-2 border rounded-md p-4">
                                            {rolesResponse?.data?.map((role) => (
                                                <FormField
                                                    key={role.id}
                                                    control={form.control}
                                                    name="roles"
                                                    render={({ field }) => {
                                                        return (
                                                            <FormItem
                                                                key={role.id}
                                                                className="flex flex-row items-start space-x-3 space-y-0"
                                                            >
                                                                <FormControl>
                                                                    <input
                                                                        type="checkbox"
                                                                        className="h-4 w-4 rounded border-primary text-primary focus:ring-primary"
                                                                        checked={field.value?.includes(role.name)}
                                                                        onChange={(e) => {
                                                                            return e.target.checked
                                                                                ? field.onChange([...field.value, role.name])
                                                                                : field.onChange(
                                                                                    field.value?.filter(
                                                                                        (value) => value !== role.name
                                                                                    )
                                                                                );
                                                                        }}
                                                                    />
                                                                </FormControl>
                                                                <FormLabel className="font-normal">
                                                                    {role.name}
                                                                </FormLabel>
                                                            </FormItem>
                                                        );
                                                    }}
                                                />
                                            ))}
                                        </div>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <div className="pt-4 flex justify-end space-x-2">
                                <Link href={`/dashboard/users/${userId}`}>
                                    <Button variant="outline" type="button">Cancel</Button>
                                </Link>
                                <Button type="submit" disabled={mutation.isPending}>
                                    {mutation.isPending ? 'Saving...' : 'Save Changes'}
                                </Button>
                            </div>
                        </form>
                    </Form>
                </CardContent>
            </Card>
        </div>
    );
}
