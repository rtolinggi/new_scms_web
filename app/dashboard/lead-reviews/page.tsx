"use client";

import React, { useMemo, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { type ColumnDef } from "@tanstack/react-table";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  ClipboardCheck,
  Clock,
  User,
} from "lucide-react";

import {
  leadReviewService,
  type LeadReviewListItem,
} from "@/services/lead-review-service";
import { formatDateSafe } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { DataTable } from "@/components/tables/data-table";
import { Skeleton } from "@/components/ui/skeleton";

const PAGE_SIZE = 10;

export default function LeadReviewQueuePage() {
  const [page, setPage] = useState(1);

  const { data, isLoading, isError, error, isFetching } = useQuery({
    queryKey: ["lead-review-queue", page, PAGE_SIZE],
    queryFn: () => leadReviewService.getQueue(page, PAGE_SIZE),
    placeholderData: keepPreviousData,
  });

  const reviews = data?.data?.data ?? [];
  const pagination = data?.data?.pagination;

  const submittedToday = reviews.filter((item) => {
    const submitted = new Date(item.report_submitted_at);
    const now = new Date();
    return (
      submitted.getDate() === now.getDate() &&
      submitted.getMonth() === now.getMonth() &&
      submitted.getFullYear() === now.getFullYear()
    );
  }).length;

  const missingCaseNumber = reviews.filter((item) => !item.case_number).length;

  const columns = useMemo<ColumnDef<LeadReviewListItem>[]>(
    () => [
      {
        accessorKey: "case_number",
        header: "Case Number",
        cell: ({ row }) => (
          <span className="font-medium text-primary">
            {row.original.case_number || "UNASSIGNED"}
          </span>
        ),
      },
      {
        id: "customer",
        header: "Customer / Product",
        accessorFn: (row) =>
          `${row.customer_name || "-"} ${row.product_name || "-"}`,
        cell: ({ row }) => (
          <div className="flex flex-col">
            <span className="font-medium">
              {row.original.customer_name || "-"}
            </span>
            <span className="text-xs text-muted-foreground">
              {row.original.product_name || "-"}
            </span>
          </div>
        ),
      },
      {
        accessorKey: "investigator_name",
        header: "Investigator",
        cell: ({ row }) => (
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10">
              <User className="h-4 w-4 text-primary" />
            </div>
            <span className="text-sm">
              {row.original.investigator_name || "-"}
            </span>
          </div>
        ),
      },
      {
        accessorKey: "report_submitted_at",
        header: "Submitted At",
        cell: ({ row }) => (
          <span className="text-sm">
            {formatDateSafe(
              row.original.report_submitted_at,
              "dd MMM yyyy HH:mm",
            )}
          </span>
        ),
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => (
          <Badge variant="secondary" className="rounded-full">
            {row.original.status.replaceAll("_", " ")}
          </Badge>
        ),
      },
      {
        id: "actions",
        header: () => <div className="text-right">Actions</div>,
        cell: ({ row }) => (
          <div className="flex items-center justify-end gap-2">
            <Button
              asChild
              size="sm"
              variant="ghost"
              className="h-8 gap-1.5 rounded-full text-muted-foreground hover:text-foreground"
            >
              <Link href={`/dashboard/review-history/${row.original.id}`}>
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
              <Link href={`/dashboard/lead-reviews/${row.original.id}`}>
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
      <div className="flex flex-col gap-6 rounded-3xl border border-border/60 bg-linear-to-br from-background via-background/80 to-primary/5 p-6 shadow-sm">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-muted-foreground">
            Quality Control
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">
            Lead Security Review Queue
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Validasi laporan investigasi sebelum diteruskan ke Anti Fraud. Fokus
            pada kualitas data, konsistensi temuan, dan kelengkapan bukti.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <Card className="bg-background/50 backdrop-blur-sm">
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-amber-500" /> Pending Review
              </CardDescription>
              <CardTitle className="text-2xl font-bold">
                {pagination?.total ?? 0}
              </CardTitle>
            </CardHeader>
          </Card>
          <Card className="bg-background/50 backdrop-blur-sm">
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-2">
                <ClipboardCheck className="h-4 w-4 text-emerald-500" />{" "}
                Submitted Today
              </CardDescription>
              <CardTitle className="text-2xl font-bold">
                {submittedToday}
              </CardTitle>
            </CardHeader>
          </Card>
          <Card className="bg-background/50 backdrop-blur-sm">
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 text-rose-500" /> Missing Case
                Number
              </CardDescription>
              <CardTitle className="text-2xl font-bold">
                {missingCaseNumber}
              </CardTitle>
            </CardHeader>
          </Card>
        </div>
      </div>

      <Card className="border-border/60 shadow-md">
        <CardContent className="p-6">
          {isLoading ? (
            <div className="space-y-4">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-64 w-full" />
            </div>
          ) : isError ? (
            <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
              Gagal memuat queue review:{" "}
              {error instanceof Error ? error.message : "Unknown error"}
            </div>
          ) : (
            <>
              <DataTable
                columns={columns}
                data={reviews}
                searchPlaceholder="Search by case, customer, product, or investigator..."
                manualPagination
                pagination={{ pageIndex: page - 1, pageSize: PAGE_SIZE }}
                onPaginationChange={(updater) => {
                  const current = { pageIndex: page - 1, pageSize: PAGE_SIZE };
                  const next =
                    typeof updater === "function" ? updater(current) : updater;
                  setPage(next.pageIndex + 1);
                }}
                pageCount={pagination?.total_pages ?? 1}
                totalRows={pagination?.total ?? reviews.length}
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
