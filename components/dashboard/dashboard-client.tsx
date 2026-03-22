'use client';

import { useAuthStore } from '@/store/auth-store';
import { InvestigatorDashboard } from '@/components/dashboard/investigator-dashboard';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import {
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    Line,
    LineChart,
    Pie,
    PieChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import {
    Briefcase,
    ShieldAlert,
    ClipboardList,
    FileText,
    TrendingUp,
    CircleCheck,
    Users,
} from 'lucide-react';

interface Translations {
    controlCenter: string;
    overviewSubtitle: string;
    welcomeBack: string;
    timeframes: Record<string, string>;
    kpiCards: Record<string, string>;
    kpiDeltas: Record<string, string>;
    caseVolumeTitle: string;
    caseVolumeDesc: string;
    caseVolumeLast7: string;
    caseVolumeCases: string;
    caseVolumeReviews: string;
    biTaskTitle: string;
    biTaskDesc: string;
    biTaskTasks: string;
    biTaskStages: Record<string, string>;
    caseStatusTitle: string;
    caseStatusDesc: string;
    caseStatus: Record<string, string>;
    activityFeedTitle: string;
    activityFeedDesc: string;
    activityFeed: Record<string, string>;
    investigatorsActive: string;
    viewSystemLogs: string;
}

interface DashboardClientProps {
    translations: Translations;
    caseVolumeData: { day: string; cases: number; reviews: number }[];
    pipelineData: { stage: string; value: number }[];
    statusData: { name: string; value: number }[];
    statusColors: string[];
}

function ChartTooltip({ active, payload, label }: { active?: boolean; payload?: any[]; label?: string }) {
    if (!active || !payload?.length) return null;
    return (
        <div className="rounded-lg border border-border/60 bg-background/95 p-3 text-xs shadow-xl">
            <p className="mb-1 text-muted-foreground">{label}</p>
            {payload.map((item, index) => (
                <div key={index} className="flex items-center justify-between gap-4">
                    <span className="text-foreground">{item.name}</span>
                    <span className="font-semibold text-foreground">{item.value}</span>
                </div>
            ))}
        </div>
    );
}

export function DashboardClient({
    translations: t,
    caseVolumeData,
    pipelineData,
    statusData,
    statusColors,
}: DashboardClientProps) {
    const { user, roles } = useAuthStore();
    const isInvestigator = roles.includes('INVESTIGATOR');

    if (isInvestigator) {
        return <InvestigatorDashboard />;
    }

    const userInitials = user?.name
        ? user.name
            .split(' ')
            .slice(0, 2)
            .map((part) => part.charAt(0))
            .join('')
        : 'U';

    // Replace the {name} placeholder in welcomeBack with the actual user name
    const welcomeBackText = t.welcomeBack.replace('{name}', user?.name || '');

    const kpiCards = [
        { key: 'activeCases', value: '128', delta: t.kpiDeltas.activeCases, icon: Briefcase },
        { key: 'pendingReviews', value: '19', delta: t.kpiDeltas.pendingReviews, icon: ShieldAlert },
        { key: 'newBiTasks', value: '46', delta: t.kpiDeltas.newBiTasks, icon: ClipboardList },
        { key: 'investigationReports', value: '31', delta: t.kpiDeltas.investigationReports, icon: FileText },
    ];

    const activityItems = [
        { title: t.activityFeed.biTaskImport, detail: t.activityFeed.biTaskImportDetail, time: '12 minutes ago' },
        { title: t.activityFeed.mappingApproved, detail: t.activityFeed.mappingApprovedDetail, time: '38 minutes ago' },
        { title: t.activityFeed.investigationSubmitted, detail: t.activityFeed.investigationSubmittedDetail, time: '1 hour ago' },
        { title: t.activityFeed.highRiskFlag, detail: t.activityFeed.highRiskFlagDetail, time: '2 hours ago' },
    ];

    return (
        <div className="space-y-8">
            <div className="flex flex-col gap-4 rounded-3xl border border-border/60 bg-gradient-to-br from-background via-background/80 to-primary/5 p-6 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-muted-foreground">{t.controlCenter}</p>
                        <h1 className="mt-2 text-3xl font-semibold tracking-tight">{t.overviewSubtitle}</h1>
                        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">{welcomeBackText}</p>
                    </div>
                    <div className="flex items-center gap-3 rounded-2xl border border-border/60 bg-card/70 p-3">
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-sky-500 text-lg font-semibold text-white">
                            {userInitials}
                        </div>
                        <div>
                            <p className="text-sm font-semibold text-foreground">{user?.name}</p>
                            <p className="text-xs text-muted-foreground">{user?.email}</p>
                            <div className="mt-2 flex flex-wrap gap-1">
                                {(user?.roles || ['ADMIN']).map((role) => (
                                    <Badge key={role} variant="secondary" className="text-[10px] uppercase tracking-[0.2em]">
                                        {role.replace('_', ' ')}
                                    </Badge>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
                <div className="flex flex-wrap gap-2">
                    {(['today', '7d', '30d', '90d'] as const).map((key, index) => (
                        <Button
                            key={key}
                            variant={index === 1 ? 'default' : 'outline'}
                            size="sm"
                            className={cn('rounded-full px-4 text-xs font-semibold', index === 1 && 'shadow-md')}
                        >
                            {t.timeframes[key]}
                        </Button>
                    ))}
                </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                {kpiCards.map((card) => {
                    const Icon = card.icon;
                    return (
                        <Card key={card.key} className="relative overflow-hidden">
                            <div className="absolute inset-0 bg-gradient-to-br from-amber-500/20 via-transparent to-transparent" />
                            <CardHeader className="relative flex flex-row items-center justify-between">
                                <div>
                                    <CardDescription>{t.kpiCards[card.key]}</CardDescription>
                                    <CardTitle className="text-2xl font-semibold">{card.value}</CardTitle>
                                </div>
                                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-background/80 shadow-sm">
                                    <Icon className="h-5 w-5 text-primary" />
                                </div>
                            </CardHeader>
                            <CardContent className="relative">
                                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                    <TrendingUp className="h-3.5 w-3.5 text-emerald-500" />
                                    <span>{card.delta}</span>
                                </div>
                            </CardContent>
                        </Card>
                    );
                })}
            </div>

            <div className="grid gap-4 lg:grid-cols-7">
                <Card className="lg:col-span-4">
                    <CardHeader className="flex flex-row items-center justify-between">
                        <div>
                            <CardTitle>{t.caseVolumeTitle}</CardTitle>
                            <CardDescription>{t.caseVolumeDesc}</CardDescription>
                        </div>
                        <Badge variant="outline" className="text-xs">{t.caseVolumeLast7}</Badge>
                    </CardHeader>
                    <CardContent className="h-72">
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={caseVolumeData} margin={{ left: 10, right: 10 }}>
                                <CartesianGrid strokeDasharray="4 4" stroke="hsl(var(--border))" />
                                <XAxis dataKey="day" tickLine={false} axisLine={false} />
                                <YAxis tickLine={false} axisLine={false} width={30} />
                                <Tooltip content={<ChartTooltip />} />
                                <Line type="monotone" dataKey="cases" stroke="hsl(var(--primary))" strokeWidth={2.5} dot={false} name={t.caseVolumeCases} />
                                <Line type="monotone" dataKey="reviews" stroke="#22C55E" strokeWidth={2} dot={false} name={t.caseVolumeReviews} />
                            </LineChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>

                <Card className="lg:col-span-3">
                    <CardHeader>
                        <CardTitle>{t.biTaskTitle}</CardTitle>
                        <CardDescription>{t.biTaskDesc}</CardDescription>
                    </CardHeader>
                    <CardContent className="h-72">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={pipelineData} margin={{ left: 0, right: 12 }}>
                                <CartesianGrid strokeDasharray="4 4" stroke="hsl(var(--border))" vertical={false} />
                                <XAxis
                                    dataKey="stage"
                                    tickLine={false}
                                    axisLine={false}
                                    fontSize={12}
                                    tickFormatter={(stage) => t.biTaskStages[stage] ?? stage}
                                />
                                <YAxis tickLine={false} axisLine={false} width={30} />
                                <Tooltip content={<ChartTooltip />} />
                                <Bar dataKey="value" radius={[8, 8, 0, 0]} fill="hsl(var(--primary))" name={t.biTaskTasks} />
                            </BarChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>
            </div>

            <div className="grid gap-4 lg:grid-cols-7">
                <Card className="lg:col-span-3">
                    <CardHeader>
                        <CardTitle>{t.caseStatusTitle}</CardTitle>
                        <CardDescription>{t.caseStatusDesc}</CardDescription>
                    </CardHeader>
                    <CardContent className="h-72">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie data={statusData} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={4}>
                                    {statusData.map((entry, index) => (
                                        <Cell key={`cell-${entry.name}`} fill={statusColors[index % statusColors.length]} />
                                    ))}
                                </Pie>
                                <Tooltip content={<ChartTooltip />} />
                            </PieChart>
                        </ResponsiveContainer>
                        <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
                            {statusData.map((item, index) => (
                                <div key={item.name} className="flex items-center gap-2">
                                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: statusColors[index] }} />
                                    <span className="text-muted-foreground">{t.caseStatus[item.name]}</span>
                                    <span className="ml-auto font-semibold text-foreground">{item.value}</span>
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>

                <Card className="lg:col-span-4">
                    <CardHeader>
                        <CardTitle>{t.activityFeedTitle}</CardTitle>
                        <CardDescription>{t.activityFeedDesc}</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {activityItems.map((item, index) => (
                            <div key={index} className="flex items-start gap-3 rounded-xl border border-border/60 bg-card/70 p-3">
                                <div className="mt-1 flex h-8 w-8 items-center justify-center rounded-full bg-primary/10">
                                    <CircleCheck className="h-4 w-4 text-primary" />
                                </div>
                                <div className="flex-1">
                                    <p className="text-sm font-semibold text-foreground">{item.title}</p>
                                    <p className="text-xs text-muted-foreground">{item.detail}</p>
                                </div>
                                <span className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">{item.time}</span>
                            </div>
                        ))}
                        <div className="flex items-center justify-between rounded-xl border border-dashed border-border/60 p-4 text-xs text-muted-foreground">
                            <div className="flex items-center gap-2">
                                <Users className="h-4 w-4" />
                                {t.investigatorsActive}
                            </div>
                            <Button variant="outline" size="sm">{t.viewSystemLogs}</Button>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
