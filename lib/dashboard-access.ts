export type AccessRule = {
  path: string;
  match: "exact" | "prefix";
  permissions?: string[];
  roles?: string[];
};

export type NavItem = {
  title: string;
  href: string;
  icon: string;
  permissions?: string[];
  roles?: string[];
};

export const dashboardAccessRules: AccessRule[] = [
  { path: "/dashboard", match: "exact" },
  {
    path: "/dashboard/bi-tasks/import",
    match: "prefix",
    permissions: ["bi_task.import"],
  },
  {
    path: "/dashboard/case-mapping",
    match: "prefix",
    permissions: ["case.mapping"],
  },
  {
    path: "/dashboard/mapping-approval",
    match: "prefix",
    permissions: ["case.mapping.approve"],
  },
  { path: "/dashboard/cases", match: "prefix", permissions: ["case.read"] },
  {
    path: "/dashboard/assign-case-number",
    match: "prefix",
    permissions: ["case.assign-number"],
  },
  {
    path: "/dashboard/visit-plans",
    match: "prefix",
    permissions: ["visit.read"],
  },
  {
    path: "/dashboard/investigation-reports",
    match: "prefix",
    permissions: ["investigation.read"],
  },
  {
    path: "/dashboard/lead-reviews",
    match: "prefix",
    permissions: ["lead_review.read"],
  },
  {
    path: "/dashboard/af-reviews",
    match: "prefix",
    permissions: ["af_review.read"],
  },
  {
    path: "/dashboard/review-history",
    match: "prefix",
    permissions: ["case.read"],
  },
  { path: "/dashboard/users", match: "prefix", permissions: ["user.manage"] },
  { path: "/dashboard/sessions", match: "prefix", roles: ["ADMIN"] },
  { path: "/dashboard/roles", match: "prefix", roles: ["ADMIN"] },
  { path: "/dashboard/permissions", match: "prefix", roles: ["ADMIN"] },
  { path: "/dashboard/audit-logs", match: "prefix", roles: ["ADMIN"] },
  {
    path: "/dashboard/reports",
    match: "prefix",
    roles: ["ADMIN", "LEAD_SECURITY"],
  },
  { path: "/dashboard/notifications", match: "prefix" },
  { path: "/dashboard/settings", match: "prefix", roles: ["ADMIN"] },
  {
    path: "/dashboard/master-data",
    match: "prefix",
    permissions: ["master_data.read"],
  },
];

export const dashboardNavItems: Array<{ title: string; items: NavItem[] }> = [
  {
    title: "Overview",
    items: [
      { title: "Dashboard", href: "/dashboard", icon: "LayoutDashboard" },
      {
        title: "Analytics",
        href: "/dashboard/reports",
        icon: "BarChart3",
        roles: ["ADMIN", "LEAD_SECURITY"],
      },
      {
        title: "Notifications",
        href: "/dashboard/notifications",
        icon: "Bell",
      },
    ],
  },
  {
    title: "Investigation",
    items: [
      {
        title: "Task List",
        href: "/dashboard/case-mapping",
        icon: "CheckSquare",
        permissions: ["case.mapping"],
      },
      {
        title: "Task Status",
        href: "/dashboard/case-mapping/status",
        icon: "FileText",
        permissions: ["case.mapping"],
      },
      {
        title: "Import BI Task",
        href: "/dashboard/bi-tasks/import",
        icon: "Upload",
        permissions: ["bi_task.import"],
      },
      {
        title: "Mapping Approval",
        href: "/dashboard/mapping-approval",
        icon: "UserCheck",
        permissions: ["case.mapping.approve"],
      },
      {
        title: "Case Monitoring",
        href: "/dashboard/cases",
        icon: "Briefcase",
        permissions: ["case.read"],
      },
      {
        title: "Assign Case Number",
        href: "/dashboard/assign-case-number",
        icon: "FileText",
        permissions: ["case.assign-number"],
      },
      {
        title: "Visit Plans",
        href: "/dashboard/visit-plans",
        icon: "MapPin",
        permissions: ["visit.read"],
      },
      {
        title: "Investigation Reports",
        href: "/dashboard/investigation-reports",
        icon: "ClipboardList",
        permissions: ["investigation.read"],
      },
      {
        title: "Lead Review",
        href: "/dashboard/lead-reviews",
        icon: "ShieldCheck",
        permissions: ["lead_review.read"],
      },
      {
        title: "AF Final Decision",
        href: "/dashboard/af-reviews",
        icon: "ShieldAlert",
        permissions: ["af_review.read"],
      },
      {
        title: "Review History",
        href: "/dashboard/review-history",
        icon: "BookOpen",
        permissions: ["case.read"],
      },
    ],
  },
  {
    title: "Administration",
    items: [
      {
        title: "User Management",
        href: "/dashboard/users",
        icon: "Users",
        permissions: ["user.manage"],
      },
      {
        title: "Sessions",
        href: "/dashboard/sessions",
        icon: "ShieldAlert",
        roles: ["ADMIN"],
      },
      {
        title: "Roles",
        href: "/dashboard/roles",
        icon: "Shield",
        roles: ["ADMIN"],
      },
      {
        title: "Permissions",
        href: "/dashboard/permissions",
        icon: "ShieldCheck",
        roles: ["ADMIN"],
      },
      {
        title: "Audit Logs",
        href: "/dashboard/audit-logs",
        icon: "Activity",
        roles: ["ADMIN"],
      },
      {
        title: "Master Data",
        href: "/dashboard/master-data",
        icon: "Database",
        permissions: ["master_data.read"],
      },
      {
        title: "Settings",
        href: "/dashboard/settings",
        icon: "Settings",
        roles: ["ADMIN"],
      },
    ],
  },
];
