"use client";

import { useMemo, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ColumnDef } from "@tanstack/react-table";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  BookOpen,
  Clock3,
  History,
  ShieldAlert,
  User,
} from "lucide-react";

import { afReviewService } from "@/services/af-review-service";
import type { AFReviewQueueItem } from "@/types/af-review";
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

const PAGE_SIZE = 10;

function getStatusBadgeClass(status: string): string {
  const s = status.toUpperCase();
  if (s === "ON_AF_REVIEW")
    return "bg-amber-100 text-amber-700 hover:bg-amber-100 dark:bg-amber-950/50 dark:text-amber-400";
  if (s.includes("CLOSED") || s.includes("DONE"))
    return "bg-slate-100 text-slate-600 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-400";
  if (s.includes("FRAUD"))
    return "bg-rose-100 text-rose-700 hover:bg-rose-100 dark:bg-rose-950/50 dark:text-rose-400";
  if (s.includes("APPROVED") || s.includes("NO_VIOLATION"))
    return "bg-emerald-100 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:text-emerald-400";
  return "";
}

export default function AFReviewQueuePage() {
  const [page, setPage] = useState(1);

  const { data, isLoading, isError, error, isFetching } = useQuery({
    queryKey: ["af-review-queue", page, PAGE_SIZE],
    queryFn: () => afReviewService.getQueue(page, PAGE_SIZE),
    placeholderData: keepPreviousData,
  });

  const items = data?.data ?? [];
  const pagination = data?.pagination;

  const reviewedToday = items.filter((item) => {
    if (!item.lead_reviewed_at) return false;
    const d = new Date(item.lead_reviewed_at);
    const now = new Date();
    return (
      d.getDate() === now.getDate() &&
      d.getMonth() === now.getMonth() &&
      d.getFullYear() === now.getFullYear()
    );
  }).length;

  const columns = useMemo<ColumnDef<AFReviewQueueItem>[]>(
    () => [
      {
        accessorKey: "case_number",
        header: "Case Number",
        meta: { headerClassName: "w-[150px]", cellClassName: "w-[150px]" },
        cell: ({ row }) => (
          <span className="font-semibold text-primary">
            {row.original.case_number || "UNASSIGNED"}
          </span>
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
        id: "team",
        header: "Investigator / Lead Reviewer",
        meta: { headerClassName: "w-[260px]", cellClassName: "w-[260px]" },
        accessorFn: (row) =>
          `${row.investigator_name || ""} ${row.lead_reviewer_name || ""}`,
        cell: ({ row }) => (
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10">
                <User className="h-3.5 w-3.5 text-primary" />
              </div>
              <span className="text-sm font-medium">
                {row.original.investigator_name || "-"}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-500/10">
                <BadgeCheck className="h-3.5 w-3.5 text-emerald-600" />
              </div>
              <span className="text-xs text-muted-foreground">
                {row.original.lead_reviewer_name || "-"}
              </span>
            </div>
          </div>
        ),
      },
      {
        accessorKey: "lead_reviewed_at",
        header: "Lead Reviewed At",
        meta: { headerClassName: "w-[180px]", cellClassName: "w-[180px]" },
        cell: ({ row }) => (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <History className="h-3.5 w-3.5 shrink-0" />
            <span>
              {formatDateSafe(
                row.original.lead_reviewed_at,
                "dd MMM yyyy HH:mm",
              )}
            </span>
          </div>
        ),
      },
      {
        accessorKey: "status",
        header: "Status",
        meta: { headerClassName: "w-[140px]", cellClassName: "w-[140px]" },
        cell: ({ row }) => (
          <Badge
            className={cn(
              "rounded-full text-xs font-medium",
              getStatusBadgeClass(row.original.status),
            )}
          >
            {row.original.status.replaceAll("_", " ")}
          </Badge>
        ),
      },
      {
        id: "actions",
        header: () => <div className="text-right">Actions</div>,
        meta: { headerClassName: "w-[180px]", cellClassName: "w-[180px]" },
        cell: ({ row }) => (
          <div className="flex items-center justify-end gap-2">
            <Button
              asChild
              size="sm"
              variant="ghost"
              className="h-8 gap-1.5 rounded-full text-muted-foreground hover:text-foreground"
            >
              <Link href={`/dashboard/review-history/${row.original.case_id}`}>
                <BookOpen className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">History</span>
              </Link>
            </Button>
            <Button
              asChild
              size="sm"
              variant="outline"
              className="h-8 gap-2 rounded-full"
            >
              <Link href={`/dashboard/af-reviews/${row.original.case_id}`}>
                Review
                <ArrowRight className="h-3.5 w-3.5" />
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
      {/* ── Header ── */}
      <div className="flex flex-col gap-6 rounded-3xl border border-border/60 bg-linear-to-br from-background via-background/80 to-emerald-500/5 p-6 shadow-sm">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-muted-foreground">
            Risk Resolution
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">
            Anti Fraud Final Decision Queue
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Finalisasi keputusan kasus yang sudah lolos Lead Review. Setelah
            submit, status case akan ditutup secara otomatis.
          </p>
        </div>

        {/* ── Stats ── */}
        <div className="grid gap-4 md:grid-cols-3">
          <Card className="bg-background/50 backdrop-blur-sm">
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-2">
                <Clock3 className="h-4 w-4 text-amber-500" /> Waiting Final
                Decision
              </CardDescription>
              <CardTitle className="text-2xl font-bold">
                {pagination?.total ?? 0}
              </CardTitle>
            </CardHeader>
          </Card>

          <Card className="bg-background/50 backdrop-blur-sm">
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-2">
                <BadgeCheck className="h-4 w-4 text-emerald-500" /> Lead
                Reviewed Today
              </CardDescription>
              <CardTitle className="text-2xl font-bold">
                {reviewedToday}
              </CardTitle>
            </CardHeader>
          </Card>

          <Card className="bg-background/50 backdrop-blur-sm">
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-rose-500" /> On AF Review
              </CardDescription>
              <CardTitle className="text-2xl font-bold">
                {items.filter((item) => item.status === "ON_AF_REVIEW").length}
              </CardTitle>
            </CardHeader>
          </Card>
        </div>
      </div>

      {/* ── Table ── */}
      <Card className="border-border/60 shadow-md">
        <CardContent className="p-6">
          {isLoading ? (
            <div className="space-y-4">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-64 w-full" />
            </div>
          ) : isError ? (
            <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
              Gagal memuat queue anti fraud:{" "}
              {error instanceof Error ? error.message : "Unknown error"}
            </div>
          ) : (
            <>
              <DataTable
                columns={columns}
                data={items}
                searchPlaceholder="Search by case number, investigator, or lead reviewer..."
                manualPagination
                pagination={{ pageIndex: page - 1, pageSize: PAGE_SIZE }}
                onPaginationChange={(updater) => {
                  const current = { pageIndex: page - 1, pageSize: PAGE_SIZE };
                  const next =
                    typeof updater === "function" ? updater(current) : updater;
                  setPage(next.pageIndex + 1);
                }}
                pageCount={pagination?.total_pages ?? 1}
                totalRows={pagination?.total ?? items.length}
              />
              {isFetching && (
                <p className="mt-3 text-xs text-muted-foreground">
                  Refreshing queue data...
                </p>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

