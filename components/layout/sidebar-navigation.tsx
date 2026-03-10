"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuthStore } from "@/store/auth-store";
import { dashboardNavItems, NavItem } from "@/lib/dashboard-access";
import { cn } from "@/lib/utils";
import {
  Activity,
  BookOpen,
  Briefcase,
  BarChart3,
  Bell,
  MapPin,
  CheckSquare,
  ChevronDown,
  ClipboardList,
  FileText,
  LayoutDashboard,
  Settings,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Upload,
  UserCheck,
  Users,
  Database,
} from "lucide-react";

const ICONS = {
  Activity,
  BookOpen,
  Briefcase,
  BarChart3,
  Bell,
  MapPin,
  CheckSquare,
  ClipboardList,
  FileText,
  LayoutDashboard,
  Settings,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Upload,
  UserCheck,
  Users,
  Database,
} as const;

function canAccess(
  item: NavItem,
  hasPermission: (permission: string) => boolean,
  hasRole: (role: string) => boolean,
): boolean {
  const permissionAllowed =
    !item.permissions || item.permissions.some(hasPermission);
  const roleAllowed = !item.roles || item.roles.some(hasRole);
  return permissionAllowed && roleAllowed;
}

export function SidebarNavigation() {
  const pathname = usePathname();
  const { hasPermission, hasRole, user } = useAuthStore();

  const navGroups = dashboardNavItems
    .map((group) => ({
      ...group,
      items: group.items.filter((item) =>
        canAccess(item, hasPermission, hasRole),
      ),
    }))
    .filter((group) => group.items.length > 0);

  return (
    <aside className="relative hidden h-full w-64 flex-col overflow-hidden rounded-2xl border border-sidebar-border/70 bg-sidebar/90 text-sidebar-foreground shadow-2xl backdrop-blur-md md:flex animate-slide-up-fade mr-2">
      <div className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-primary/20 blur-2xl" />
      <div className="relative flex h-16 items-center border-b border-sidebar-border/70 px-5">
        <div className="mr-3 rounded-xl bg-primary/15 p-2.5 shadow-inner">
          <Shield className="h-5 w-5 text-sidebar-primary" />
        </div>
        <div>
          <p className="text-[11px] uppercase tracking-[0.2em] text-sidebar-foreground/55">
            SCMS
          </p>
          <p className="text-sm font-semibold tracking-wide text-sidebar-foreground">
            Control Panel
          </p>
        </div>
      </div>

      <div className="relative flex-1 space-y-6 overflow-y-auto px-3 py-5 custom-scrollbar">
        {navGroups.map((group, index) => (
          <SidebarGroup
            key={index}
            title={group.title}
            items={group.items}
            pathname={pathname}
          />
        ))}
      </div>

      <div className="relative border-t border-sidebar-border/70 bg-sidebar-accent/10 p-4">
        <div className="flex items-center rounded-xl border border-sidebar-border/60 bg-sidebar-accent/15 p-2.5 transition-all duration-300 hover:bg-sidebar-accent/30 hover:shadow-md">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-linear-to-br from-sidebar-primary to-cyan-500 text-sm font-bold uppercase text-white shadow-md">
            {user?.name?.charAt(0) || "U"}
          </div>
          <div className="ml-3 min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-sidebar-foreground">
              {user?.name}
            </p>
            <p className="truncate text-xs text-sidebar-foreground/60">
              {user?.email}
            </p>
          </div>
        </div>
      </div>
    </aside>
  );
}

function SidebarGroup({
  title,
  items,
  pathname,
}: {
  title: string;
  items: NavItem[];
  pathname: string;
}) {
  const hasActiveItem = items.some(
    (item) => pathname === item.href || pathname.startsWith(`${item.href}/`),
  );
  const [isOpen, setIsOpen] = useState(hasActiveItem || title === "Overview");

  return (
    <div className="space-y-1.5">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="group flex w-full items-center justify-between rounded-md px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-sidebar-foreground/50 transition-colors hover:text-sidebar-foreground"
      >
        {title}
        <ChevronDown
          className={cn(
            "h-4 w-4 transition-transform duration-300",
            isOpen ? "rotate-180" : "",
          )}
        />
      </button>
      <div
        className={cn(
          "grid transition-all duration-300 ease-in-out",
          isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
        )}
      >
        <div className="overflow-hidden">
          <nav className="space-y-1 mt-1">
            {items.map((item) => {
              const isActive =
                pathname === item.href || pathname.startsWith(`${item.href}/`);
              const Icon = ICONS[item.icon as keyof typeof ICONS];
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "group relative flex items-center overflow-hidden rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200",
                    isActive
                      ? "border border-sidebar-primary/25 bg-sidebar-primary/15 text-sidebar-primary shadow-sm"
                      : "text-sidebar-foreground/70 outline-1 outline-transparent hover:translate-x-1 hover:bg-sidebar-accent/70 hover:text-sidebar-accent-foreground hover:outline-sidebar-border",
                  )}
                >
                  {isActive && (
                    <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-sidebar-primary rounded-r-md"></div>
                  )}
                  <Icon
                    className={cn(
                      "mr-3 h-5 w-5 shrink-0 transition-transform duration-300 group-hover:scale-110",
                      isActive
                        ? "text-sidebar-primary"
                        : "text-sidebar-foreground/50 group-hover:text-sidebar-foreground",
                    )}
                  />
                  {item.title}
                </Link>
              );
            })}
          </nav>
        </div>
      </div>
    </div>
  );
}
