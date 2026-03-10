'use client';

import { ReactNode } from 'react';
import { SidebarNavigation } from './sidebar-navigation';
import { TopNavbar } from './top-navbar';

interface DashboardLayoutProps {
    children: ReactNode;
}

export function DashboardLayout({ children }: DashboardLayoutProps) {
    return (
        <div className="relative flex h-screen overflow-hidden p-3 md:p-4">
            <div className="pointer-events-none absolute inset-0 opacity-60">
                <div className="absolute -left-24 top-0 h-72 w-72 rounded-full bg-primary/20 blur-3xl" />
                <div className="absolute -right-24 bottom-0 h-72 w-72 rounded-full bg-accent/30 blur-3xl" />
            </div>

            <SidebarNavigation />
            <div className="relative flex flex-1 flex-col overflow-hidden rounded-2xl border border-border/70 bg-card/75 shadow-xl backdrop-blur-md animate-slide-up-fade">
                <TopNavbar />
                <main className="flex-1 overflow-y-auto px-4 py-5 md:px-6 md:py-6">
                    {children}
                </main>
            </div>
        </div>
    );
}
