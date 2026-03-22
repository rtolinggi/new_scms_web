'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import {
    Calendar,
    MapPin,
    PlayCircle,
    CheckCircle2,
    FilePlus2,
    Clock,
    ArrowRight,
    Map
} from 'lucide-react';
import { toast } from 'sonner';
import Link from 'next/link';

import { visitPlanService } from '@/services/visit-plan-service';
import { useAuthStore } from '@/store/auth-store';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

export function InvestigatorDashboard() {
    const { user } = useAuthStore();
    const queryClient = useQueryClient();
    const today = format(new Date(), 'yyyy-MM-dd');

    // 1. Fetch Today's Visits (Morning Brief)
    const { data: todayVisits, isLoading: isLoadingVisits } = useQuery({
        queryKey: ['today-visits', user?.id],
        queryFn: () => visitPlanService.getVisitPlans({
            investigator_id: user?.id,
            visit_date: today,
            limit: 10
        }),
        enabled: !!user?.id,
    });

    // 2. Fetch Completed Visits awaiting report (Direct Shortcuts)
    const { data: pendingReports, isLoading: isLoadingPending } = useQuery({
        queryKey: ['pending-reports', user?.id],
        queryFn: () => visitPlanService.getVisitPlans({
            investigator_id: user?.id,
            status: 'COMPLETED',
            limit: 5
        }),
        enabled: !!user?.id,
    });

    // Mutation to Start Visit
    const startVisitMutation = useMutation({
        mutationFn: (id: string) => visitPlanService.updateVisitStatus(id, { status: 'IN_PROGRESS' }),
        onSuccess: () => {
            toast.success('Visit started successfully!');
            queryClient.invalidateQueries({ queryKey: ['today-visits'] });
        },
        onError: () => {
            toast.error('Failed to start visit.');
        }
    });

    const getUserInitials = (name?: string) => {
        if (!name) return 'U';
        return name.split(' ').slice(0, 2).map(p => p[0]).join('').toUpperCase();
    };

    return (
        <div className="space-y-8">
            {/* Welcome Header */}
            <div className="flex flex-col gap-4 rounded-3xl border border-border/60 bg-gradient-to-br from-background via-background/80 to-primary/5 p-6 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-muted-foreground">Investigator Field Portal</p>
                        <h1 className="mt-2 text-3xl font-semibold tracking-tight">Focus for Today</h1>
                        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
                            Hello, {user?.name}. You have {todayVisits?.pagination.total || 0} visits scheduled for today.
                        </p>
                    </div>
                </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
                {/* Morning Brief: Today's Visits */}
                <Card className="lg:col-span-2 shadow-lg border-primary/10 overflow-hidden">
                    <CardHeader className="bg-primary/5 border-b border-primary/10">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <div className="p-2 bg-primary/10 rounded-lg">
                                    <Calendar className="h-5 w-5 text-primary" />
                                </div>
                                <div>
                                    <CardTitle>Morning Brief</CardTitle>
                                    <CardDescription>Today's field visit schedule ({format(new Date(), 'dd MMMM yyyy')})</CardDescription>
                                </div>
                            </div>
                            <Link href="/dashboard/visit-plans">
                                <Button variant="ghost" size="sm" className="text-primary hover:text-primary hover:bg-primary/5">
                                    View All <ArrowRight className="ml-1 h-3.5 w-3.5" />
                                </Button>
                            </Link>
                        </div>
                    </CardHeader>
                    <CardContent className="p-0">
                        {isLoadingVisits ? (
                            <div className="p-6 space-y-4">
                                {[1, 2, 3].map(i => <Skeleton key={i} className="h-24 w-full rounded-2xl" />)}
                            </div>
                        ) : todayVisits?.data && todayVisits.data.length > 0 ? (
                            <div className="divide-y divide-border/60">
                                {todayVisits.data.map((visit) => (
                                    <div key={visit.id} className="p-6 hover:bg-muted/30 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                        <div className="space-y-2">
                                            <div className="flex items-center gap-2">
                                                <Badge variant="outline" className="font-mono text-[10px] uppercase tracking-wider">
                                                    {visit.case_number || 'NO CASE #'}
                                                </Badge>
                                                <Badge className={cn(
                                                    "text-[10px] uppercase tracking-wider",
                                                    visit.status === 'PLANNED' && "bg-blue-500/10 text-blue-500 border-blue-500/20",
                                                    visit.status === 'IN_PROGRESS' && "bg-amber-500/10 text-amber-500 border-amber-500/20 animate-pulse",
                                                    visit.status === 'COMPLETED' && "bg-emerald-500/10 text-emerald-500 border-emerald-500/20"
                                                )}>
                                                    {visit.status.replace('_', ' ')}
                                                </Badge>
                                            </div>
                                            <h3 className="font-semibold text-lg flex items-center gap-2">
                                                {visit.visit_type} Visit
                                            </h3>
                                            <div className="flex flex-col gap-1 text-sm text-muted-foreground">
                                                <div className="flex items-start gap-2">
                                                    <MapPin className="h-4 w-4 mt-0.5 shrink-0 text-primary/70" />
                                                    <span className="line-clamp-2">{visit.address}</span>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2 shrink-0">
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                className="rounded-xl flex-1 sm:flex-none"
                                                asChild
                                            >
                                                <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(visit.address)}`} target="_blank" rel="noopener noreferrer">
                                                    <Map className="mr-2 h-4 w-4" /> Map
                                                </a>
                                            </Button>
                                            {visit.status === 'PLANNED' ? (
                                                <Button
                                                    size="sm"
                                                    className="rounded-xl flex-1 sm:flex-none shadow-md shadow-primary/20"
                                                    onClick={() => startVisitMutation.mutate(visit.id)}
                                                    disabled={startVisitMutation.isPending}
                                                >
                                                    <PlayCircle className="mr-2 h-4 w-4" /> Start Visit
                                                </Button>
                                            ) : visit.status === 'IN_PROGRESS' ? (
                                                <Link href={`/dashboard/visit-plans/${visit.id}`}>
                                                    <Button variant="secondary" size="sm" className="rounded-xl flex-1 sm:flex-none bg-amber-500/10 text-amber-600 hover:bg-amber-500/20 border-amber-500/20">
                                                        <Clock className="mr-2 h-4 w-4" /> In Progress
                                                    </Button>
                                                </Link>
                                            ) : (
                                                <Button disabled variant="ghost" size="sm" className="rounded-xl">
                                                    <CheckCircle2 className="mr-2 h-4 w-4" /> Visited
                                                </Button>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="p-12 text-center">
                                <div className="mx-auto w-16 h-16 bg-muted rounded-full flex items-center justify-center mb-4">
                                    <Calendar className="h-8 w-8 text-muted-foreground" />
                                </div>
                                <h4 className="font-semibold text-foreground">No visits today</h4>
                                <p className="text-sm text-muted-foreground mt-1">Take a break or plan some new visits from the case management module.</p>
                                <Button className="mt-6 rounded-xl" variant="outline" asChild>
                                    <Link href="/dashboard/cases">Go to Case Management</Link>
                                </Button>
                            </div>
                        )}
                    </CardContent>
                </Card>

                {/* Right Column: Pending Reports & Quick Actions */}
                <div className="space-y-6">
                    {/* Quick Shortcuts: Create Report */}
                    <Card className="border-emerald-500/20 shadow-lg">
                        <CardHeader className="bg-emerald-500/5 pb-4">
                            <div className="flex items-center gap-2 text-emerald-600">
                                <FilePlus2 className="h-5 w-5" />
                                <CardTitle className="text-lg">Ready for Report</CardTitle>
                            </div>
                            <CardDescription>Quick shortcuts for completed visits</CardDescription>
                        </CardHeader>
                        <CardContent className="pt-4 px-3">
                            {isLoadingPending ? (
                                <div className="space-y-2 p-2">
                                    <Skeleton className="h-12 w-full rounded-xl" />
                                    <Skeleton className="h-12 w-full rounded-xl" />
                                </div>
                            ) : pendingReports?.data && pendingReports.data.length > 0 ? (
                                <div className="space-y-2">
                                    {pendingReports.data.map(visit => (
                                        <div key={visit.id} className="flex items-center justify-between p-3 rounded-2xl border border-border/40 hover:bg-muted/50 transition-colors group">
                                            <div className="flex flex-col">
                                                <span className="text-[10px] font-mono text-muted-foreground">Case {visit.case_number}</span>
                                                <span className="text-xs font-semibold">{visit.visit_type} Visit</span>
                                            </div>
                                            <Link href={`/dashboard/investigation-reports/create?case_id=${visit.case_id}`}>
                                                <Button size="sm" variant="ghost" className="h-8 w-8 p-0 rounded-full opacity-0 group-hover:opacity-100 transition-opacity bg-emerald-500 text-white hover:bg-emerald-600 hover:text-white">
                                                    <FilePlus2 className="h-4 w-4" />
                                                </Button>
                                            </Link>
                                        </div>
                                    ))}
                                    <Link href="/dashboard/investigation-reports">
                                        <Button variant="link" className="w-full text-xs text-emerald-600 gap-1 h-auto mt-2">
                                            View all ready cases <ArrowRight className="h-3 w-3" />
                                        </Button>
                                    </Link>
                                </div>
                            ) : (
                                <div className="py-4 text-center text-sm text-muted-foreground px-4">
                                    No completed visits pending for reports.
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    {/* Stats Summary for Investigator */}
                    <Card className="bg-primary text-primary-foreground shadow-xl overflow-hidden relative">
                        <div className="absolute top-0 right-0 p-8 transform translate-x-1/2 -translate-y-1/2 bg-white/10 rounded-full w-48 h-48 blur-2xl" />
                        <CardHeader className="relative pb-2">
                            <CardTitle className="text-lg opacity-90">Your Performance</CardTitle>
                        </CardHeader>
                        <CardContent className="relative space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div className="p-3 bg-white/10 rounded-2xl backdrop-blur-sm">
                                    <p className="text-[10px] uppercase tracking-wider opacity-80">Reports Sent</p>
                                    <p className="text-2xl font-bold">12</p>
                                </div>
                                <div className="p-3 bg-white/10 rounded-2xl backdrop-blur-sm">
                                    <p className="text-[10px] uppercase tracking-wider opacity-80">Success Rate</p>
                                    <p className="text-2xl font-bold">92%</p>
                                </div>
                            </div>
                            <Button variant="secondary" className="w-full rounded-xl bg-white text-primary hover:bg-white/90 font-semibold" asChild>
                                <Link href="/dashboard/reports">View Full Stats</Link>
                            </Button>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}
