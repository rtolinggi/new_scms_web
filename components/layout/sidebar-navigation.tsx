"use client";

import React, { useMemo, useState } from "react";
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

function isNavItemMatch(pathname: string, href: string): boolean {
  if (href === "/dashboard") {
    return pathname === href;
  }

  return pathname === href || pathname.startsWith(`${href}/`);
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

  const activeHref = useMemo(() => {
    const allItems = navGroups.flatMap((group) => group.items);
    const matchingItems = allItems.filter((item) =>
      isNavItemMatch(pathname, item.href),
    );

    if (matchingItems.length === 0) {
      return null;
    }

    return matchingItems.sort((a, b) => b.href.length - a.href.length)[0].href;
  }, [navGroups, pathname]);

  return (
    <aside className="relative mr-2 hidden h-full w-72 shrink-0 self-stretch flex-col overflow-hidden rounded-[28px] border border-sidebar-border/70 bg-sidebar/90 text-sidebar-foreground shadow-[0_24px_80px_rgba(15,23,42,0.18)] backdrop-blur-xl md:flex animate-slide-up-fade">
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(255,255,255,0.08),transparent_22%,transparent_80%,rgba(14,165,233,0.08))]" />
      <div className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-primary/20 blur-2xl" />
      <div className="pointer-events-none absolute bottom-12 left-0 h-32 w-32 rounded-full bg-cyan-400/10 blur-3xl" />
      <div className="relative flex h-16 items-center border-b border-sidebar-border/70 px-5">
        <div className="mr-3 rounded-2xl bg-primary/15 p-2.5 shadow-inner ring-1 ring-white/15">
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

      <div className="custom-scrollbar relative flex-1 space-y-6 overflow-y-auto px-3 py-5">
        {navGroups.map((group, index) => (
          <SidebarGroup
            key={`${group.title}-${pathname}-${index}`}
            title={group.title}
            items={group.items}
            activeHref={activeHref}
          />
        ))}
      </div>

      <div className="relative border-t border-sidebar-border/70 bg-sidebar-accent/10 p-4">
        <div className="flex items-center rounded-2xl border border-sidebar-border/60 bg-sidebar-accent/15 p-2.5 transition-all duration-300 hover:bg-sidebar-accent/30 hover:shadow-md">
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
  activeHref,
}: {
  title: string;
  items: NavItem[];
  activeHref: string | null;
}) {
  const hasActiveItem = items.some((item) => item.href === activeHref);
  const [isOpen, setIsOpen] = useState(hasActiveItem || title === "Overview");

  return (
    <div className="space-y-1.5">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="group flex w-full items-center justify-between rounded-md px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-sidebar-foreground/50 transition-colors hover:text-sidebar-foreground"
      >
        <span className="relative">
          {title}
          {hasActiveItem && (
            <span className="absolute -bottom-1 left-0 h-px w-full bg-sidebar-primary/70" />
          )}
        </span>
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
          <nav className="mt-1 space-y-1.5">
            {items.map((item) => {
              const isActive = item.href === activeHref;
              const Icon = ICONS[item.icon as keyof typeof ICONS];
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "group relative flex items-center overflow-hidden rounded-2xl px-3.5 py-3 text-sm font-medium transition-all duration-300",
                    isActive
                      ? "border border-sidebar-primary/25 bg-[linear-gradient(135deg,rgba(14,165,233,0.18),rgba(37,99,235,0.12))] text-sidebar-primary shadow-[0_12px_30px_rgba(14,165,233,0.14)]"
                      : "text-sidebar-foreground/72 outline-1 outline-transparent hover:translate-x-1.5 hover:bg-sidebar-accent/80 hover:text-sidebar-accent-foreground hover:outline-sidebar-border",
                  )}
                >
                  {isActive && (
                    <>
                      <div className="absolute inset-0 animate-active-nav-glow bg-[radial-gradient(circle_at_left,rgba(14,165,233,0.18),transparent_55%)]" />
                      <div className="absolute left-0 top-1/2 h-7 w-1 -translate-y-1/2 rounded-r-md bg-sidebar-primary" />
                    </>
                  )}
                  <Icon
                    className={cn(
                      "mr-3 h-5 w-5 shrink-0 transition-transform duration-300 group-hover:scale-110",
                      isActive
                        ? "text-sidebar-primary"
                        : "text-sidebar-foreground/50 group-hover:text-sidebar-foreground",
                    )}
                  />
                  <span className="relative z-10">{item.title}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </div>
    </div>
  );
}

