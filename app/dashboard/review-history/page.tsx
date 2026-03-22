"use client";

import { useMemo, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import Link from "next/link";
import {
  BadgeCheck,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Circle,
  Clock,
  FileSearch,
  RotateCcw,
  Shield,
  ShieldAlert,
  User,
  XCircle,
} from "lucide-react";

import { caseService } from "@/services/case-service";
import type { CaseItem, CaseStatus } from "@/types/case";
import { cn, formatDateSafe } from "@/lib/utils";

import { DataTable } from "@/components/tables/data-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

// ─────────────────────────────────────────────
// Types & Constants
// ─────────────────────────────────────────────

const PAGE_SIZE = 15;

type StageFilter = "all" | "ON_LEAD_REVIEW" | "ON_AF_REVIEW" | "CLOSED" | "RETURNED_TO_INVESTIGATOR";

interface StageTab {
  value: StageFilter;
  label: string;
  icon: React.ReactNode;
  description: string;
}

const STAGE_TABS: StageTab[] = [
  {
    value: "all",
    label: "Semua Kasus",
    icon: <BookOpen className="h-4 w-4" />,
    description: "Seluruh kasus yang sedang berjalan",
  },
  {
    value: "ON_LEAD_REVIEW",
    label: "Lead Review",
    icon: <Shield className="h-4 w-4" />,
    description: "Laporan investigasi sedang divalidasi",
  },
  {
    value: "ON_AF_REVIEW",
    label: "AF Review",
    icon: <ShieldAlert className="h-4 w-4" />,
    description: "Menunggu keputusan Anti Fraud",
  },
  {
    value: "CLOSED",
    label: "Selesai",
    icon: <CheckCircle2 className="h-4 w-4" />,
    description: "Keputusan akhir sudah ditetapkan",
  },
  {
    value: "RETURNED_TO_INVESTIGATOR",
    label: "Dikembalikan",
    icon: <RotateCcw className="h-4 w-4" />,
    description: "Dikembalikan ke investigator",
  },
];

// ─────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────

type StepState = "done" | "active" | "returned" | "pending";

interface ReviewStep {
  key: string;
  shortLabel: string;
  state: StepState;
}

function getReviewSteps(status: CaseStatus): ReviewStep[] {
  const DONE_AFTER_INVESTIGATION: CaseStatus[] = [
    "ON_LEAD_REVIEW",
    "RETURNED_TO_INVESTIGATOR",
    "ON_AF_REVIEW",
    "CLOSED",
  ];
  const DONE_AFTER_LEAD: CaseStatus[] = ["ON_AF_REVIEW", "CLOSED"];

  const investigationDone = DONE_AFTER_INVESTIGATION.includes(status);
  const leadDone = DONE_AFTER_LEAD.includes(status);
  const afDone = status === "CLOSED";
  const isReturned = status === "RETURNED_TO_INVESTIGATOR";
  const isOnLead = status === "ON_LEAD_REVIEW";
  const isOnAF = status === "ON_AF_REVIEW";

  return [
    {
      key: "investigation",
      shortLabel: "Inv",
      state: investigationDone ? "done" : status === "INVESTIGATION" || status === "NEW" ? "active" : "pending",
    },
    {
      key: "lead",
      shortLabel: "LR",
      state: isReturned
        ? "returned"
        : leadDone
          ? "done"
          : isOnLead
            ? "active"
            : "pending",
    },
    {
      key: "af",
      shortLabel: "AF",
      state: afDone ? "done" : isOnAF ? "active" : "pending",
    },
  ];
}

function StepDot({ state, label }: { state: StepState; label: string }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <div
        className={cn(
          "flex h-7 w-7 items-center justify-center rounded-full border-2 text-xs font-bold transition-all",
          state === "done" &&
            "border-emerald-500 bg-emerald-500 text-white",
          state === "active" &&
            "border-primary bg-primary/10 text-primary ring-2 ring-primary/20",
          state === "returned" &&
            "border-amber-500 bg-amber-100 text-amber-700",
          state === "pending" &&
            "border-border bg-muted/50 text-muted-foreground",
        )}
      >
        {state === "done" ? (
          <CheckCircle2 className="h-3.5 w-3.5" />
        ) : state === "returned" ? (
          <RotateCcw className="h-3 w-3" />
        ) : state === "active" ? (
          <Circle className="h-2.5 w-2.5 fill-primary" />
        ) : (
          <span className="text-[9px]">{label}</span>
        )}
      </div>
    </div>
  );
}

function ReviewChainIndicator({ status }: { status: CaseStatus }) {
  const steps = getReviewSteps(status);
  return (
    <div className="flex items-center gap-0.5">
      {steps.map((step, idx) => (
        <div key={step.key} className="flex items-center">
          <StepDot state={step.state} label={step.shortLabel} />
          {idx < steps.length - 1 && (
            <div
              className={cn(
                "mx-0.5 h-0.5 w-5 rounded-full transition-colors",
                step.state === "done" ? "bg-emerald-400" : "bg-border",
              )}
            />
          )}
        </div>
      ))}
    </div>
  );
}

const STATUS_BADGE: Record<
  CaseStatus,
  { label: string; className: string }
> = {
  NEW: {
    label: "New",
    className:
      "bg-slate-100 text-slate-600 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-300",
  },
  INVESTIGATION: {
    label: "Investigation",
    className:
      "bg-blue-100 text-blue-700 hover:bg-blue-100 dark:bg-blue-950/50 dark:text-blue-400",
  },
  ON_LEAD_REVIEW: {
    label: "Lead Review",
    className:
      "bg-violet-100 text-violet-700 hover:bg-violet-100 dark:bg-violet-950/50 dark:text-violet-400",
  },
  RETURNED_TO_INVESTIGATOR: {
    label: "Returned",
    className:
      "bg-amber-100 text-amber-700 hover:bg-amber-100 dark:bg-amber-950/50 dark:text-amber-400",
  },
  ON_AF_REVIEW: {
    label: "AF Review",
    className:
      "bg-orange-100 text-orange-700 hover:bg-orange-100 dark:bg-orange-950/50 dark:text-orange-400",
  },
  CLOSED: {
    label: "Closed",
    className:
      "bg-emerald-100 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:text-emerald-400",
  },
};

function countDoneSteps(status: CaseStatus): number {
  return getReviewSteps(status).filter((s) => s.state === "done").length;
}

// ─────────────────────────────────────────────
// Main Page
// ─────────────────────────────────────────────

export default function ReviewHistoryPage() {
  const [activeTab, setActiveTab] = useState<StageFilter>("all");
  const [page, setPage] = useState(1);

  const { data, isLoading, isError, error, isFetching } = useQuery({
    queryKey: ["review-history", activeTab, page, PAGE_SIZE],
    queryFn: () =>
      caseService.getCases({
        page,
        limit: PAGE_SIZE,
        status: activeTab === "all" ? undefined : (activeTab as CaseStatus),
      }),
    placeholderData: keepPreviousData,
  });

  const cases = data?.data ?? [];
  const pagination = data?.pagination;

  // ── Stats ──
  const closedCount = activeTab === "CLOSED" ? pagination?.total : undefined;
  const leadCount = activeTab === "ON_LEAD_REVIEW" ? pagination?.total : undefined;
  const afCount = activeTab === "ON_AF_REVIEW" ? pagination?.total : undefined;
  const totalCount = pagination?.total ?? 0;

  // ── Columns ──
  const columns = useMemo<ColumnDef<CaseItem>[]>(
    () => [
      {
        accessorKey: "case_number",
        header: "Case Number",
        meta: { headerClassName: "w-[160px]", cellClassName: "w-[160px]" },
        cell: ({ row }) => (
          <div className="flex flex-col gap-0.5">
            <span className="font-semibold text-primary">
              {row.original.case_number || "UNASSIGNED"}
            </span>
            <span className="text-[11px] text-muted-foreground">
              {formatDateSafe(row.original.created_at, "dd MMM yyyy")}
            </span>
          </div>
        ),
      },
      {
        accessorKey: "user_id",
        header: "User ID",
        meta: { headerClassName: "w-[140px]", cellClassName: "w-[140px]" },
        cell: ({ row }) => (
          <span className="block max-w-[110px] truncate font-mono text-xs" title={row.original.user_id || "-"}>
            {row.original.user_id || "-"}
          </span>
        ),
      },
      {
        accessorKey: "investigator_name",
        header: "Investigator",
        meta: { headerClassName: "w-[200px]", cellClassName: "w-[200px]" },
        cell: ({ row }) => (
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10">
              <User className="h-3.5 w-3.5 text-primary" />
            </div>
            <span className="text-sm">
              {row.original.investigator_name || "—"}
            </span>
          </div>
        ),
      },
      {
        id: "review_chain",
        header: "Review Progress",
        meta: { headerClassName: "w-[220px]", cellClassName: "w-[220px]" },
        cell: ({ row }) => {
          const status = row.original.status;
          const steps = getReviewSteps(status);
          const labels = ["Investigation", "Lead Review", "AF Decision"];
          return (
            <div className="flex items-center gap-1">
              {steps.map((step, idx) => (
                <div key={step.key} className="flex items-center">
                  <div className="flex flex-col items-center gap-1">
                    <div
                      className={cn(
                        "flex h-6 w-6 items-center justify-center rounded-full border text-[10px] font-bold",
                        step.state === "done" &&
                          "border-emerald-500 bg-emerald-500 text-white",
                        step.state === "active" &&
                          "border-primary bg-primary/10 text-primary",
                        step.state === "returned" &&
                          "border-amber-500 bg-amber-100 text-amber-700",
                        step.state === "pending" &&
                          "border-border bg-muted/40 text-muted-foreground",
                      )}
                      title={labels[idx]}
                    >
                      {step.state === "done" ? (
                        <CheckCircle2 className="h-3 w-3" />
                      ) : step.state === "returned" ? (
                        <RotateCcw className="h-2.5 w-2.5" />
                      ) : step.state === "active" ? (
                        <Circle className="h-2 w-2 fill-primary" />
                      ) : (
                        <XCircle className="h-2.5 w-2.5 opacity-30" />
                      )}
                    </div>
                  </div>
                  {idx < steps.length - 1 && (
                    <div
                      className={cn(
                        "mx-1 h-px w-4",
                        step.state === "done" ? "bg-emerald-400" : "bg-border",
                      )}
                    />
                  )}
                </div>
              ))}
              <span className="ml-2 text-xs text-muted-foreground">
                {countDoneSteps(row.original.status)}/3
              </span>
            </div>
          );
        },
      },
      {
        accessorKey: "status",
        header: "Status",
        meta: { headerClassName: "w-[140px]", cellClassName: "w-[140px]" },
        cell: ({ row }) => {
          const s = row.original.status;
          const cfg = STATUS_BADGE[s] ?? {
            label: s,
            className: "",
          };
          return (
            <Badge className={cn("rounded-full text-xs font-medium", cfg.className)}>
              {cfg.label}
            </Badge>
          );
        },
      },
      {
        id: "last_activity",
        header: "Last Activity",
        meta: { headerClassName: "w-[140px]", cellClassName: "w-[140px]" },
        cell: ({ row }) => {
          const date = row.original.closed_at || row.original.case_start_date || row.original.created_at;
          return (
            <span className="text-sm text-muted-foreground">
              {formatDateSafe(date, "dd MMM yyyy")}
            </span>
          );
        },
      },
      {
        id: "actions",
        header: () => <div className="text-right">Action</div>,
        meta: { headerClassName: "w-[180px]", cellClassName: "w-[180px]" },
        cell: ({ row }) => (
          <div className="text-right">
            <Button
              asChild
              size="sm"
              variant="outline"
              className="h-8 gap-1.5 rounded-full"
            >
              <Link href={`/dashboard/review-history/${row.original.id}`}>
                <FileSearch className="h-3.5 w-3.5" />
                Lihat Laporan
              </Link>
            </Button>
          </div>
        ),
      },
    ],
    [],
  );

  return (
    <div className="space-y-8">
      {/* ── Page Header ── */}
      <div className="flex flex-col gap-6 rounded-3xl border border-border/60 bg-linear-to-br from-background via-background/80 to-primary/5 p-6 shadow-sm">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-muted-foreground">
            Transparansi & Rekam Jejak
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">
            Review History
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Baca dan pantau laporan investigasi, hasil review Lead Security, dan
            keputusan akhir Anti Fraud dalam satu tampilan terpadu.
          </p>
        </div>

        {/* ── Stats row ── */}
        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-4">
          <Card className="bg-background/50 backdrop-blur-sm">
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-primary" /> Total Kasus
              </CardDescription>
              <CardTitle className="text-2xl font-bold">{totalCount}</CardTitle>
            </CardHeader>
          </Card>
          <Card className="bg-background/50 backdrop-blur-sm">
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-2">
                <Shield className="h-4 w-4 text-violet-500" /> Lead Review
              </CardDescription>
              <CardTitle className="text-2xl font-bold">
                {leadCount ?? "—"}
              </CardTitle>
            </CardHeader>
          </Card>
          <Card className="bg-background/50 backdrop-blur-sm">
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-orange-500" /> AF Review
              </CardDescription>
              <CardTitle className="text-2xl font-bold">
                {afCount ?? "—"}
              </CardTitle>
            </CardHeader>
          </Card>
          <Card className="bg-background/50 backdrop-blur-sm">
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-2">
                <BadgeCheck className="h-4 w-4 text-emerald-500" /> Selesai
              </CardDescription>
              <CardTitle className="text-2xl font-bold">
                {closedCount ?? "—"}
              </CardTitle>
            </CardHeader>
          </Card>
        </div>
      </div>

      {/* ── Review Chain Legend ── */}
      <div className="flex flex-wrap items-center gap-6 rounded-2xl border border-border/60 bg-muted/20 px-5 py-3 text-xs text-muted-foreground">
        <span className="font-semibold text-foreground">Review Progress:</span>
        <div className="flex items-center gap-2">
          <div className="flex h-5 w-5 items-center justify-center rounded-full border border-emerald-500 bg-emerald-500 text-white">
            <CheckCircle2 className="h-3 w-3" />
          </div>
          <span>Selesai</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex h-5 w-5 items-center justify-center rounded-full border border-primary bg-primary/10 text-primary">
            <Circle className="h-2 w-2 fill-primary" />
          </div>
          <span>Sedang Berjalan</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex h-5 w-5 items-center justify-center rounded-full border border-amber-500 bg-amber-100 text-amber-700">
            <RotateCcw className="h-2.5 w-2.5" />
          </div>
          <span>Dikembalikan</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex h-5 w-5 items-center justify-center rounded-full border border-border bg-muted/40 text-muted-foreground">
            <XCircle className="h-2.5 w-2.5 opacity-30" />
          </div>
          <span>Belum Dimulai</span>
        </div>
        <span className="ml-auto font-mono text-[11px]">Inv → Lead Review → AF Decision</span>
      </div>

      {/* ── Filter Tabs ── */}
      <Tabs
        value={activeTab}
        onValueChange={(v) => {
          setActiveTab(v as StageFilter);
          setPage(1);
        }}
      >
        <TabsList className="grid h-auto w-full grid-cols-5 gap-2 bg-transparent p-0">
          {STAGE_TABS.map((tab) => (
            <TabsTrigger
              key={tab.value}
              value={tab.value}
              className="h-11 rounded-xl border border-border/60 bg-background/50 text-xs sm:text-sm data-[state=active]:border-primary/30 data-[state=active]:bg-primary/5 data-[state=active]:text-primary"
            >
              <span className="mr-1.5 hidden sm:inline">{tab.icon}</span>
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>

        {/* Tab description strip */}
        <div className="mt-3 flex items-center gap-2 rounded-xl border border-border/40 bg-muted/20 px-4 py-2.5 text-sm text-muted-foreground">
          <Clock className="h-3.5 w-3.5 shrink-0" />
          {STAGE_TABS.find((t) => t.value === activeTab)?.description}
        </div>
      </Tabs>

      {/* ── Data Table ── */}
      <Card className="border-border/60 shadow-md">
        <CardContent className="p-6">
          {isLoading ? (
            <div className="space-y-4">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-72 w-full" />
            </div>
          ) : isError ? (
            <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
              Gagal memuat data kasus:{" "}
              {error instanceof Error ? error.message : "Unknown error"}
            </div>
          ) : cases.length === 0 ? (
            <div className="flex flex-col items-center gap-4 py-16 text-center text-muted-foreground">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-border/60 bg-muted/30">
                <BookOpen className="h-7 w-7 text-muted-foreground/50" />
              </div>
              <div>
                <p className="font-medium text-foreground">
                  Tidak ada kasus ditemukan
                </p>
                <p className="mt-1 text-sm">
                  {activeTab === "all"
                    ? "Belum ada kasus dalam sistem."
                    : `Tidak ada kasus dengan status "${STAGE_TABS.find((t) => t.value === activeTab)?.label}".`}
                </p>
              </div>
            </div>
          ) : (
            <>
              <DataTable
                columns={columns}
                data={cases}
                searchPlaceholder="Cari berdasarkan nomor kasus atau investigator..."
                manualPagination
                pagination={{ pageIndex: page - 1, pageSize: PAGE_SIZE }}
                onPaginationChange={(updater) => {
                  const current = { pageIndex: page - 1, pageSize: PAGE_SIZE };
                  const next =
                    typeof updater === "function" ? updater(current) : updater;
                  setPage(next.pageIndex + 1);
                }}
                pageCount={pagination?.total_pages ?? 1}
                totalRows={pagination?.total ?? cases.length}
              />
              {isFetching && (
                <p className="mt-3 text-xs text-muted-foreground">
                  Memperbarui data...
                </p>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* ── Quick access hint ── */}
      <div className="flex items-start gap-3 rounded-2xl border border-border/40 bg-muted/10 p-4 text-sm text-muted-foreground">
        <ChevronRight className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
        <p>
          Klik tombol{" "}
          <span className="font-semibold text-foreground">Lihat Laporan</span>{" "}
          pada setiap baris untuk membaca laporan investigasi, hasil review Lead
          Security, dan keputusan akhir Anti Fraud secara lengkap.
        </p>
      </div>
    </div>
  );
}




