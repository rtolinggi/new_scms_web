'use client';

import { ReactNode, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useMutation } from '@tanstack/react-query';
import { Activity, ArrowRight, LockKeyhole, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';

import { useAuthStore } from '@/store/auth-store';
import { authService } from '@/services/auth-service';

import { Button } from '@/components/ui/button';
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';

const loginSchema = z.object({
    email: z.string().email({ message: 'Invalid email address' }),
    password: z.string().min(6, { message: 'Password must be at least 6 characters' }),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export default function LoginPage() {
    const router = useRouter();
    const loginFn = useAuthStore((state) => state.login);
    const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
    const isInitialized = useAuthStore((state) => state.isInitialized);
    const [serverError, setServerError] = useState<string | null>(null);

    useEffect(() => {
        if (isInitialized && isAuthenticated) {
            router.replace(`/dashboard`);
        }
    }, [isAuthenticated, isInitialized, router]);

    const form = useForm<LoginFormValues>({
        resolver: zodResolver(loginSchema),
        defaultValues: {
            email: '',
            password: '',
        },
    });

    const mutation = useMutation({
        mutationFn: (values: LoginFormValues) => authService.login(values.email, values.password),
        onSuccess: (data) => {
            if (data.success) {
                toast.success('Login successful.');
                loginFn(
                    data.data.user,
                    data.data.access_token,
                    data.data.refresh_token,
                    data.data.user.roles,
                    data.data.user.permissions || []
                );
                router.push(`/dashboard`);
            } else {
                setServerError(data.message || 'Login failed');
                toast.error('Login failed. Please check your credentials.');
            }
        },
        onError: (error: unknown) => {
            const message =
                (error as { response?: { data?: { message?: string } } })?.response?.data?.message ||
                'Connection error. Please try again.';
            setServerError(message);
            toast.error(message);
        },
    });

    function onSubmit(values: LoginFormValues) {
        setServerError(null);
        mutation.mutate(values);
    }

    return (
        <div className="min-h-screen overflow-hidden bg-[radial-gradient(circle_at_top_left,#dbeafe_0,#f8fafc_35%,#f8fafc_100%)] p-4 md:p-6 dark:bg-[radial-gradient(circle_at_top_left,#0f172a_0,#111827_40%,#0b1120_100%)]">
            <div className="mx-auto grid h-[calc(100vh-2rem)] max-w-6xl overflow-hidden rounded-3xl border border-slate-200/70 bg-white shadow-[0_20px_80px_-35px_rgba(15,23,42,0.4)] dark:border-slate-800 dark:bg-slate-950/80 dark:shadow-[0_30px_90px_-50px_rgba(0,0,0,0.8)] md:grid-cols-2 md:h-[calc(100vh-3rem)]">
                <section className="relative hidden overflow-hidden bg-slate-900 p-10 text-white md:flex md:flex-col md:justify-between dark:bg-slate-950">
                    <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-cyan-400/25 blur-3xl animate-drift-slow" />
                    <div className="absolute -bottom-24 -left-20 h-80 w-80 rounded-full bg-blue-500/20 blur-3xl animate-drift-reverse" />
                    <div className="absolute left-10 top-24 h-20 w-20 rounded-full border border-white/10 bg-white/5 backdrop-blur-sm animate-orbit-soft" />
                    <div className="absolute bottom-20 right-16 h-4 w-4 rounded-full bg-cyan-300/80 animate-float-delayed" />
                    <div className="absolute right-28 top-1/3 h-2 w-2 rounded-full bg-sky-200/80 animate-float-slow" />

                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                        <div className="relative w-72 opacity-95 animate-float-slow">
                            <div className="absolute inset-0 rounded-full bg-cyan-400/10 blur-3xl animate-pulse-soft" />
                            <InvestigatorIllustration />
                        </div>
                    </div>

                    <div className="relative space-y-4">
                        <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs uppercase tracking-[0.2em] text-cyan-200 backdrop-blur-sm">
                            <Activity className="h-3.5 w-3.5" />
                            Security Case Management System
                        </div>
                        <h1 className="text-4xl font-semibold leading-tight">
                            SCMS Control Center
                        </h1>
                        <p className="max-w-md text-sm text-slate-300">
                            Secure access to BI task intake, case mapping approval, and enterprise role governance.
                        </p>
                    </div>

                    <div className="relative space-y-4">
                        <Feature text="Role-based access control and policy guardrails" icon={<ShieldCheck className="h-4 w-4" />} />
                        <Feature text="JWT session and refresh lifecycle enforcement" icon={<LockKeyhole className="h-4 w-4" />} />
                    </div>
                </section>

                <section className="relative flex items-center justify-center overflow-hidden bg-slate-50 p-6 md:p-10 dark:bg-slate-900/60">
                    <div className="absolute -top-24 right-10 h-56 w-56 rounded-full bg-cyan-200/40 blur-3xl dark:bg-cyan-500/20" />
                    <div className="absolute -bottom-24 left-10 h-64 w-64 rounded-full bg-blue-200/30 blur-3xl dark:bg-blue-700/20" />
                    <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(148,163,184,0.2)_0,transparent_45%),radial-gradient(circle_at_80%_10%,rgba(56,189,248,0.12)_0,transparent_50%)] dark:bg-[radial-gradient(circle_at_20%_20%,rgba(30,41,59,0.65)_0,transparent_50%),radial-gradient(circle_at_80%_10%,rgba(14,116,144,0.35)_0,transparent_55%)]" />
                    <div className="relative w-full max-w-md space-y-6">
                        <div className="overflow-hidden rounded-[30px] border border-slate-200/70 bg-[linear-gradient(180deg,rgba(255,255,255,0.95),rgba(255,255,255,0.88))] p-8 shadow-[0_30px_60px_-40px_rgba(15,23,42,0.7)] backdrop-blur dark:border-slate-700/60 dark:bg-[linear-gradient(180deg,rgba(15,23,42,0.92),rgba(15,23,42,0.82))] dark:shadow-[0_35px_80px_-50px_rgba(0,0,0,0.9)]">
                            <div className="space-y-2">
                                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">Welcome back</p>
                                <h2 className="text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">Sign in to SCMS</h2>
                                <p className="text-sm text-slate-500 dark:text-slate-300">Use your corporate account to continue.</p>
                            </div>

                            {serverError && (
                                <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/60 dark:text-red-200">
                                    {serverError}
                                </div>
                            )}

                            <Form {...form}>
                                <form onSubmit={form.handleSubmit(onSubmit)} className="mt-6 space-y-4">
                                    <FormField
                                        control={form.control}
                                        name="email"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Email</FormLabel>
                                                <FormControl>
                                                    <Input placeholder="admin@scms.local" type="email" className="h-11 rounded-2xl" {...field} />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    <FormField
                                        control={form.control}
                                        name="password"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Password</FormLabel>
                                                <FormControl>
                                                    <Input placeholder="******" type="password" className="h-11 rounded-2xl" {...field} />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    <Button type="submit" className="h-11 w-full gap-2 rounded-2xl" disabled={mutation.isPending}>
                                        {mutation.isPending ? 'Signing in...' : 'Continue'}
                                        {!mutation.isPending && <ArrowRight className="h-4 w-4" />}
                                    </Button>
                                </form>
                            </Form>
                        </div>

                        <div className="grid gap-3 rounded-[24px] border border-slate-200/70 bg-white/80 px-5 py-4 text-xs text-slate-600 shadow-sm backdrop-blur dark:border-slate-700/60 dark:bg-slate-900/70 dark:text-slate-300">
                            <div className="flex items-center justify-between">
                                <span className="font-semibold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">Security Status</span>
                                <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-200">Secure</span>
                            </div>
                            <div className="flex items-center justify-between text-sm text-slate-700 dark:text-slate-200">
                                <span>Last successful login</span>
                                <span className="font-semibold">Today, 08:42</span>
                            </div>
                            <div className="flex items-center justify-between text-sm text-slate-700 dark:text-slate-200">
                                <span>Security policy</span>
                                <span className="font-semibold">SCMS-RBAC-02</span>
                            </div>
                        </div>
                    </div>
                </section>
            </div>
        </div>
    );
}

function Feature({ text, icon }: { text: string; icon: ReactNode }) {
    return (
        <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-slate-200 backdrop-blur-sm">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-cyan-200">
                {icon}
            </span>
            <span>{text}</span>
        </div>
    );
}

function InvestigatorIllustration() {
    return (
        <svg viewBox="0 0 320 320" aria-hidden="true" className="h-full w-full overflow-visible">
            <defs>
                <linearGradient id="coat" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#0EA5E9" stopOpacity="0.7" />
                    <stop offset="100%" stopColor="#0369A1" stopOpacity="0.9" />
                </linearGradient>
                <linearGradient id="glass" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.9" />
                    <stop offset="100%" stopColor="#0EA5E9" stopOpacity="0.5" />
                </linearGradient>
                <radialGradient id="torch" cx="0.2" cy="0.5" r="0.8">
                    <stop offset="0%" stopColor="#FDE68A" stopOpacity="0.95" />
                    <stop offset="45%" stopColor="#FBBF24" stopOpacity="0.65" />
                    <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
                </radialGradient>
            </defs>
            <g className="animate-float-delayed origin-center">
                <path d="M0 140 L120 90 L120 220 L0 200 Z" fill="url(#torch)" className="animate-torch-glow" />
                <circle cx="160" cy="96" r="44" fill="#F1F5F9" opacity="0.9" />
                <rect x="118" y="54" width="84" height="40" rx="18" fill="#0F172A" opacity="0.9" />
                <rect x="120" y="74" width="80" height="20" rx="10" fill="#1E293B" />
                <rect x="116" y="140" width="88" height="88" rx="30" fill="url(#coat)" />
                <rect x="96" y="150" width="40" height="64" rx="20" fill="#0F172A" opacity="0.85" />
                <rect x="184" y="150" width="40" height="64" rx="20" fill="#0F172A" opacity="0.85" />
                <g className="origin-[230px_196px] animate-lens-zoom">
                    <circle cx="230" cy="196" r="30" fill="url(#glass)" />
                    <circle cx="230" cy="196" r="16" fill="#0F172A" opacity="0.3" />
                    <circle cx="230" cy="196" r="36" fill="#38BDF8" opacity="0.12" className="animate-lens-pulse" />
                    <path d="M206 212 L176 242" stroke="#0F172A" strokeWidth="12" strokeLinecap="round" />
                    <path d="M206 212 L176 242" stroke="#94A3B8" strokeWidth="5" strokeLinecap="round" />
                </g>
                <path d="M78 256 H242" stroke="#94A3B8" strokeWidth="10" strokeLinecap="round" opacity="0.6" />
                <circle cx="120" cy="236" r="10" fill="#0EA5E9" />
                <path d="M120 229 L126 236 L120 243 L114 236 Z" fill="#F8FAFC" opacity="0.9" />
                <circle cx="110" cy="256" r="6" fill="#38BDF8" />
                <circle cx="140" cy="256" r="6" fill="#0EA5E9" />
                <circle cx="170" cy="256" r="6" fill="#38BDF8" />
                <ellipse cx="70" cy="238" rx="10" ry="6" fill="#0F172A" opacity="0.4" />
                <ellipse cx="54" cy="252" rx="10" ry="6" fill="#0F172A" opacity="0.35" />
                <ellipse cx="90" cy="264" rx="10" ry="6" fill="#0F172A" opacity="0.3" />
            </g>
        </svg>
    );
}

