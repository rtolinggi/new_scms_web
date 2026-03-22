'use client';

import { useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Area,
    AreaChart,
    Bar,
    BarChart,
    CartesianGrid,
    Line,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts';
import type { TooltipProps } from 'recharts';
import { cn } from '@/lib/utils';
import { Activity, Clock3, FileCheck, ShieldCheck, TrendingUp } from 'lucide-react';

const timeSeriesData = [
    { period: 'W1', cases: 42, approved: 31 },
    { period: 'W2', cases: 48, approved: 37 },
    { period: 'W3', cases: 55, approved: 44 },
    { period: 'W4', cases: 51, approved: 39 },
    { period: 'W5', cases: 63, approved: 50 },
    { period: 'W6', cases: 58, approved: 46 },
];

const regionalData = [
    { region: 'Jakarta', total: 84 },
    { region: 'Bandung', total: 52 },
    { region: 'Surabaya', total: 47 },
    { region: 'Makassar', total: 31 },
];

const funnelData = [
    { stage: 'Imported', value: 160 },
    { stage: 'Mapped', value: 124 },
    { stage: 'Approved', value: 98 },
    { stage: 'Closed', value: 62 },
];

const investigatorLoad = [
    { name: 'A. Putra', cases: 18, trend: '+12%' },
    { name: 'S. Rahma', cases: 15, trend: '+8%' },
    { name: 'N. Wijaya', cases: 13, trend: '+4%' },
    { name: 'D. Kartika', cases: 11, trend: '+3%' },
];

const kpis = [
    { title: 'Total Cases', value: '346', delta: '+8% MoM', icon: Activity },
    { title: 'Approval Rate', value: '78%', delta: '+3% MoM', icon: ShieldCheck },
    { title: 'Avg Resolution', value: '3.4d', delta: '-0.6d', icon: Clock3 },
    { title: 'Reports Completed', value: '112', delta: '+14% MoM', icon: FileCheck },
];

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

export default function ReportsPage() {
    const dateRange = useMemo(() => ['7D', '30D', '90D', 'YTD'], []);

    return (
        <div className="space-y-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.3em] text-muted-foreground">Analytics</p>
                    <h1 className="mt-2 text-3xl font-semibold tracking-tight">Case Performance Insights</h1>
                    <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
                        Monitor throughput, mapping approvals, and investigator performance using real-time operational signals.
                    </p>
                </div>
                <div className="flex flex-wrap gap-2">
                    {dateRange.map((range, index) => (
                        <Button
                            key={range}
                            variant={index === 1 ? 'default' : 'outline'}
                            size="sm"
                            className={cn('rounded-full px-4 text-xs font-semibold', index === 1 && 'shadow-md')}
                        >
                            {range}
                        </Button>
                    ))}
                </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                {kpis.map((kpi) => {
                    const Icon = kpi.icon;
                    return (
                        <Card key={kpi.title}>
                            <CardHeader className="flex flex-row items-center justify-between">
                                <div>
                                    <CardDescription>{kpi.title}</CardDescription>
                                    <CardTitle className="text-2xl font-semibold">{kpi.value}</CardTitle>
                                </div>
                                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/10">
                                    <Icon className="h-5 w-5 text-primary" />
                                </div>
                            </CardHeader>
                            <CardContent>
                                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                    <TrendingUp className="h-3.5 w-3.5 text-emerald-500" />
                                    {kpi.delta}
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
                            <CardTitle>Case Throughput</CardTitle>
                            <CardDescription>Monthly submissions vs approvals</CardDescription>
                        </div>
                        <Badge variant="outline" className="text-xs">Last 6 weeks</Badge>
                    </CardHeader>
                    <CardContent className="h-72">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={timeSeriesData} margin={{ left: 10, right: 10 }}>
                                <defs>
                                    <linearGradient id="cases" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.5} />
                                        <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="4 4" stroke="hsl(var(--border))" />
                                <XAxis dataKey="period" tickLine={false} axisLine={false} />
                                <YAxis tickLine={false} axisLine={false} width={30} />
                                <Tooltip content={<ChartTooltip />} />
                                <Area type="monotone" dataKey="cases" stroke="hsl(var(--primary))" fill="url(#cases)" name="Cases" />
                                <Line type="monotone" dataKey="approved" stroke="#22C55E" strokeWidth={2} dot={false} name="Approved" />
                            </AreaChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>

                <Card className="lg:col-span-3">
                    <CardHeader>
                        <CardTitle>Approval Funnel</CardTitle>
                        <CardDescription>BI tasks to closure</CardDescription>
                    </CardHeader>
                    <CardContent className="h-72">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={funnelData} margin={{ left: 0, right: 12 }}>
                                <CartesianGrid strokeDasharray="4 4" stroke="hsl(var(--border))" vertical={false} />
                                <XAxis dataKey="stage" tickLine={false} axisLine={false} fontSize={12} />
                                <YAxis tickLine={false} axisLine={false} width={30} />
                                <Tooltip content={<ChartTooltip />} />
                                <Bar dataKey="value" radius={[8, 8, 0, 0]} fill="#6366F1" name="Tasks" />
                            </BarChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>
            </div>

            <div className="grid gap-4 lg:grid-cols-7">
                <Card className="lg:col-span-4">
                    <CardHeader>
                        <CardTitle>Regional Case Load</CardTitle>
                        <CardDescription>Top provinces by active cases</CardDescription>
                    </CardHeader>
                    <CardContent className="h-72">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={regionalData} margin={{ left: 0, right: 12 }} layout="vertical">
                                <CartesianGrid strokeDasharray="4 4" stroke="hsl(var(--border))" horizontal={false} />
                                <XAxis type="number" tickLine={false} axisLine={false} />
                                <YAxis dataKey="region" type="category" tickLine={false} axisLine={false} width={90} />
                                <Tooltip content={<ChartTooltip />} />
                                <Bar dataKey="total" radius={[0, 8, 8, 0]} fill="hsl(var(--primary))" name="Cases" />
                            </BarChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>

                <Card className="lg:col-span-3">
                    <CardHeader>
                        <CardTitle>Investigator Load</CardTitle>
                        <CardDescription>Active workload distribution</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {investigatorLoad.map((item) => (
                            <div key={item.name} className="flex items-center justify-between rounded-xl border border-border/60 bg-card/70 p-3">
                                <div>
                                    <p className="text-sm font-semibold text-foreground">{item.name}</p>
                                    <p className="text-xs text-muted-foreground">{item.cases} active cases</p>
                                </div>
                                <Badge variant="outline" className="text-xs text-emerald-500">{item.trend}</Badge>
                            </div>
                        ))}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
