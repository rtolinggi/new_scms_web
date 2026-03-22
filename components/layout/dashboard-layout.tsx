'use client';

import { ReactNode } from 'react';
import { SidebarNavigation } from './sidebar-navigation';
import { TopNavbar } from './top-navbar';

interface DashboardLayoutProps {
    children: ReactNode;
}

export function DashboardLayout({ children }: DashboardLayoutProps) {
    return (
        <div className="relative flex h-screen overflow-hidden bg-[radial-gradient(circle_at_top_left,rgba(59,130,246,0.14),transparent_28%),radial-gradient(circle_at_bottom_right,rgba(14,165,233,0.14),transparent_22%),linear-gradient(180deg,rgba(248,250,252,0.98),rgba(241,245,249,0.92))] p-3 md:p-4 dark:bg-[radial-gradient(circle_at_top_left,rgba(59,130,246,0.16),transparent_26%),radial-gradient(circle_at_bottom_right,rgba(14,165,233,0.18),transparent_24%),linear-gradient(180deg,rgba(2,6,23,0.98),rgba(15,23,42,0.94))]">
            <div className="pointer-events-none absolute inset-0 opacity-80">
                <div className="absolute inset-0 bg-[linear-gradient(135deg,rgba(255,255,255,0.2),transparent_34%,transparent_66%,rgba(14,165,233,0.08))] dark:bg-[linear-gradient(135deg,rgba(255,255,255,0.04),transparent_34%,transparent_66%,rgba(14,165,233,0.08))]" />
                <div className="absolute -left-24 top-0 h-72 w-72 rounded-full bg-primary/20 blur-3xl" />
                <div className="absolute -right-24 bottom-0 h-72 w-72 rounded-full bg-accent/30 blur-3xl" />
            </div>

            <SidebarNavigation />
            <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-[30px] border border-border/60 bg-card/78 shadow-[0_24px_80px_rgba(15,23,42,0.12)] backdrop-blur-xl animate-slide-up-fade">
                <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent" />
                <TopNavbar />
                <main className="custom-scrollbar flex-1 overflow-y-auto px-4 py-5 md:px-6 md:py-6">
                    <div className="animate-subtle-rise">{children}</div>
                </main>
            </div>
        </div>
    );
}

