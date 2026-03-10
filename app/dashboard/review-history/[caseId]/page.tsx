"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  BadgeCheck,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  Circle,
  ClipboardList,
  ExternalLink,
  FileSearch,
  History,
  RotateCcw,
  Shield,
  ShieldAlert,
  User,
  XCircle,
} from "lucide-react";

import { afReviewService } from "@/services/af-review-service";
import type { AFFinalResult, AFTimelineItem } from "@/types/af-review";
import { cn, formatDateSafe } from "@/lib/utils";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

// ─────────────────────────────────────────────
// Constants
// ─────────────────────────────────────────────

const INVESTIGATION_GROUPS: Array<{ title: string; keys: string[] }> = [
  {
    title: "Customer Visit Findings",
    keys: [
      "customer_contactable",
      "customer_present",
      "customer_address_valid",
      "customer_working",
      "customer_work_address_valid",
    ],
  },
  {
    title: "Product Verification",
    keys: ["get_new_product", "customer_show_product", "product_same"],
  },
  {
    title: "Financial Findings",
    keys: ["dp_paid", "pay_extra"],
  },
  {
    title: "Intermediary & Ownership",
    keys: [
      "intermediator_involved",
      "info_belong_customer",
      "customer_commit_loan",
    ],
  },
  {
    title: "Emergency Contacts",
    keys: ["ec1_contactable", "ec1_result", "ec2_contactable", "ec2_result"],
  },
  {
    title: "Statements",
    keys: [
      "customer_statement",
      "sc_statement",
      "promotor_statement",
      "other_statement",
      "report_description",
      "remark",
    ],
  },
  {
    title: "Result Summary",
    keys: [
      "home_visit_result",
      "home_visit_result_name",
      "overall_result",
      "overall_result_name",
      "status",
      "submitted_at",
      "updated_at",
      "evidence_url",
    ],
  },
];

const LEAD_REVIEW_GROUPS: Array<{ title: string; keys: string[] }> = [
  {
    title: "Review Decision",
    keys: [
      "review_result",
      "fraud",
      "sc_violation",
      "pos_violation",
      "recommend_special_investigation",
    ],
  },
  {
    title: "Case Assessment",
    keys: ["case_result", "case_result_detail", "case_summary"],
  },
  {
    title: "Recommendations",
    keys: [
      "recommend_action_sc",
      "recommend_action_pos",
      "recommend_collection_action",
      "evidence_check",
    ],
  },
  {
    title: "Reviewer Notes",
    keys: [
      "remark",
      "reviewed_at",
      "lead_reviewed_at",
      "reviewer_name",
      "lead_reviewer_name",
    ],
  },
];

const HIDDEN_KEYS = new Set([
  "id",
  "case_id",
  "investigator_id",
  "reviewer_id",
  "risk_category_id",
  "risk_detail_category_id",
]);

const FINAL_RESULT_CONFIG: Record<
  AFFinalResult,
  { label: string; badgeClass: string; icon: React.ReactNode }
> = {
  FRAUD_CONFIRMED: {
    label: "Fraud Confirmed",
    badgeClass:
      "bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-400",
    icon: <ShieldAlert className="h-4 w-4" />,
  },
  VIOLATION_CONFIRMED: {
    label: "Violation Confirmed",
    badgeClass:
      "bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400",
    icon: <AlertTriangle className="h-4 w-4" />,
  },
  NO_VIOLATION: {
    label: "No Violation",
    badgeClass:
      "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400",
    icon: <BadgeCheck className="h-4 w-4" />,
  },
  INSUFFICIENT_EVIDENCE: {
    label: "Insufficient Evidence",
    badgeClass:
      "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400",
    icon: <FileSearch className="h-4 w-4" />,
  },
};

// ─────────────────────────────────────────────
// Helper functions
// ─────────────────────────────────────────────

type Primitive = string | number | boolean | null | undefined;

function toLabel(key: string): string {
  return key
    .replace(/_/g, " ")
    .replace(/\b\w/g, (m) => m.toUpperCase())
    .replace("Ec1", "EC1")
    .replace("Ec2", "EC2")
    .replace("Url", "URL")
    .replace("Sc ", "SC ")
    .replace("Pos ", "POS ")
    .replace("Af ", "AF ");
}

function normalizeValue(value: unknown): string {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (Array.isArray(value)) return value.length === 0 ? "—" : value.join(", ");
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

function isUrl(value: unknown): value is string {
  if (typeof value !== "string" || !value) return false;
  try {
    const u = new URL(value);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

function isBooleanish(value: unknown): boolean {
  return typeof value === "boolean";
}

// Build grouped data from a Record, using a groups definition
function buildGroups(
  data: Record<string, unknown>,
  groupDefs: Array<{ title: string; keys: string[] }>,
): Array<{ title: string; entries: Array<[string, unknown]> }> {
  const byKey = new Map(Object.entries(data));
  const usedKeys = new Set<string>();

  const groups = groupDefs
    .map((g) => {
      const entries = g.keys
        .filter((k) => byKey.has(k))
        .map((k) => {
          usedKeys.add(k);
          return [k, byKey.get(k)] as [string, unknown];
        });
      return { title: g.title, entries };
    })
    .filter((g) => g.entries.length > 0);

  // Remaining keys not matched by any group
  const others = Object.entries(data).filter(
    ([k]) => !HIDDEN_KEYS.has(k) && !usedKeys.has(k),
  );
  if (others.length > 0) {
    groups.push({ title: "Additional Information", entries: others });
  }

  return groups;
}

// ─────────────────────────────────────────────
// Sub-components
// ─────────────────────────────────────────────

function BoolIcon({ value }: { value: boolean }) {
  return value ? (
    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
  ) : (
    <XCircle className="h-4 w-4 text-rose-500" />
  );
}

function DataCard({ label, value }: { label: string; value: unknown }) {
  const isBool = isBooleanish(value);
  const isLink = isUrl(value);
  const strVal = normalizeValue(value);

  return (
    <div className="rounded-xl border border-border/50 bg-background/80 p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      {isBool ? (
        <div className="mt-1 flex items-center gap-2 text-sm font-medium">
          <BoolIcon value={value as boolean} />
          <span>{value ? "Yes" : "No"}</span>
        </div>
      ) : isLink ? (
        <a
          href={value as string}
          target="_blank"
          rel="noreferrer"
          className="mt-1 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
        >
          Open Link
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      ) : (
        <p className="mt-1 text-sm font-medium wrap-break-word">{strVal}</p>
      )}
    </div>
  );
}

function DataGroup({
  title,
  entries,
  icon,
}: {
  title: string;
  entries: Array<[string, unknown]>;
  icon?: React.ReactNode;
}) {
  if (!entries.length) return null;
  return (
    <div className="rounded-2xl border border-border/60 bg-linear-to-b from-background to-muted/20 p-5">
      <div className="mb-4 flex items-center gap-2">
        {icon && <span className="text-primary">{icon}</span>}
        <h4 className="text-sm font-semibold uppercase tracking-wide text-primary">
          {title}
        </h4>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {entries.map(([k, v]) => (
          <DataCard key={k} label={toLabel(k)} value={v} />
        ))}
      </div>
    </div>
  );
}

function EmptySection({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-border/40 bg-muted/20 py-12 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-border/60 bg-background">
        <BookOpen className="h-5 w-5 text-muted-foreground/50" />
      </div>
      <p className="text-sm text-muted-foreground">{message}</p>
    </div>
  );
}

// ── Review Chain Stepper ──

type StepState = "done" | "active" | "pending" | "returned";

interface ChainStep {
  label: string;
  sublabel: string;
  date: string | null;
  state: StepState;
  icon: React.ReactNode;
}

function ReviewChainStepper({ steps }: { steps: ChainStep[] }) {
  return (
    <div className="flex items-start justify-between gap-2">
      {steps.map((step, idx) => (
        <div key={step.label} className="flex flex-1 items-start gap-2">
          {/* Step block */}
          <div className="flex flex-1 flex-col items-center text-center">
            {/* Circle indicator */}
            <div
              className={cn(
                "flex h-10 w-10 items-center justify-center rounded-full border-2 shadow-sm",
                step.state === "done" &&
                  "border-emerald-500 bg-emerald-500 text-white",
                step.state === "active" &&
                  "border-primary bg-primary/10 text-primary ring-4 ring-primary/10",
                step.state === "returned" &&
                  "border-amber-500 bg-amber-100 text-amber-700",
                step.state === "pending" &&
                  "border-border bg-muted/30 text-muted-foreground",
              )}
            >
              {step.state === "done" ? (
                <CheckCircle2 className="h-5 w-5" />
              ) : step.state === "returned" ? (
                <RotateCcw className="h-4 w-4" />
              ) : step.state === "active" ? (
                <Circle className="h-3.5 w-3.5 fill-primary" />
              ) : (
                step.icon
              )}
            </div>

            {/* Labels */}
            <p
              className={cn(
                "mt-2 text-sm font-semibold",
                step.state === "done" &&
                  "text-emerald-700 dark:text-emerald-400",
                step.state === "active" && "text-primary",
                step.state === "returned" &&
                  "text-amber-700 dark:text-amber-400",
                step.state === "pending" && "text-muted-foreground",
              )}
            >
              {step.label}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {step.sublabel}
            </p>
            {step.date && (
              <p className="mt-1 text-[11px] font-mono text-muted-foreground/70">
                {formatDateSafe(step.date, "dd MMM yyyy")}
              </p>
            )}
          </div>

          {/* Connector line */}
          {idx < steps.length - 1 && (
            <div className="mt-5 shrink-0 pt-0">
              <div
                className={cn(
                  "h-0.5 w-8 rounded-full",
                  step.state === "done" ? "bg-emerald-400" : "bg-border",
                )}
              />
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

// ── Vertical Timeline ──

function CaseTimelineVertical({ events }: { events: AFTimelineItem[] }) {
  if (!events.length) {
    return (
      <EmptySection message="Tidak ada event timeline yang tersedia untuk kasus ini." />
    );
  }

  return (
    <div className="space-y-0">
      {events.map((event, idx) => (
        <div key={event.id} className="relative flex gap-4 pb-6 pl-1">
          {idx < events.length - 1 && (
            <div className="absolute left-3.5 top-7 h-[calc(100%-8px)] w-0.5 bg-border" />
          )}
          <div className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-primary bg-primary/10">
            <History className="h-3.5 w-3.5 text-primary" />
          </div>
          <div className="min-w-0 flex-1 rounded-xl border border-border/50 bg-background p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Badge
                variant="outline"
                className="rounded-full text-xs font-semibold"
              >
                {event.event_type.replace(/_/g, " ")}
              </Badge>
              <p className="text-xs text-muted-foreground">
                {formatDateSafe(event.created_at, "PPP HH:mm")}
              </p>
            </div>
            <p className="mt-2 text-sm text-muted-foreground">
              {event.description || "—"}
            </p>
            {event.actor_name && (
              <div className="mt-2 flex items-center gap-1.5">
                <div className="flex h-5 w-5 items-center justify-center rounded-full bg-muted">
                  <User className="h-3 w-3 text-muted-foreground" />
                </div>
                <p className="text-xs text-muted-foreground">
                  {event.actor_name}
                </p>
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Sidebar summary row ──

function SummaryRow({
  label,
  value,
  highlight,
}: {
  label: string;
  value: string | null | undefined;
  highlight?: boolean;
}) {
  return (
    <div className="flex flex-col gap-0.5 border-b border-border/30 pb-3 last:border-0 last:pb-0">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span
        className={cn(
          "text-sm font-medium wrap-break-word",
          highlight && "text-primary",
        )}
      >
        {value || "—"}
      </span>
    </div>
  );
}

// ─────────────────────────────────────────────
// Main Page
// ─────────────────────────────────────────────

export default function ReviewHistoryDetailPage() {
  const params = useParams<{ caseId: string }>();
  const caseId = Array.isArray(params.caseId)
    ? params.caseId[0]
    : params.caseId;

  const {
    data: detailRes,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["af-review-detail", caseId],
    queryFn: () => afReviewService.getDetail(caseId),
    enabled: Boolean(caseId),
  });

  const detail = detailRes?.data;
  const caseSummary = detail?.case_summary;
  const investigationReport = detail?.investigation_report;
  const leadReview = detail?.lead_review;
  const timeline = detail?.case_timeline ?? [];
  const afReview = detail?.existing_af_review;

  // ── Compute review chain stepper steps ──
  const chainSteps = useMemo((): ChainStep[] => {
    const status = caseSummary?.status ?? "";

    const DONE_INV = [
      "ON_LEAD_REVIEW",
      "RETURNED_TO_INVESTIGATOR",
      "ON_AF_REVIEW",
      "CLOSED",
    ];
    const DONE_LEAD = ["ON_AF_REVIEW", "CLOSED"];

    const invDone = DONE_INV.includes(status);
    const leadDone = DONE_LEAD.includes(status);
    const afDone = status === "CLOSED";
    const isReturned = status === "RETURNED_TO_INVESTIGATOR";
    const isOnLead = status === "ON_LEAD_REVIEW";
    const isOnAF = status === "ON_AF_REVIEW";
    const isInvestigating = status === "INVESTIGATION" || status === "NEW";

    return [
      {
        label: "Investigation",
        sublabel: invDone
          ? "Report Submitted"
          : isInvestigating
            ? "In Progress"
            : "Pending",
        date:
          (investigationReport?.submitted_at as string | null) ??
          (investigationReport?.updated_at as string | null) ??
          null,
        state: invDone ? "done" : isInvestigating ? "active" : "pending",
        icon: <ClipboardList className="h-4 w-4" />,
      },
      {
        label: "Lead Review",
        sublabel: isReturned
          ? "Returned to Investigator"
          : leadDone
            ? "Review Approved"
            : isOnLead
              ? "In Review"
              : "Pending",
        date:
          (leadReview?.lead_reviewed_at as string | null) ??
          (leadReview?.reviewed_at as string | null) ??
          null,
        state: isReturned
          ? "returned"
          : leadDone
            ? "done"
            : isOnLead
              ? "active"
              : "pending",
        icon: <Shield className="h-4 w-4" />,
      },
      {
        label: "AF Decision",
        sublabel: afDone
          ? (afReview?.final_result?.replaceAll("_", " ") ?? "Decided")
          : isOnAF
            ? "Under Review"
            : "Pending",
        date: afReview?.created_at ?? null,
        state: afDone ? "done" : isOnAF ? "active" : "pending",
        icon: <ShieldAlert className="h-4 w-4" />,
      },
    ];
  }, [caseSummary, investigationReport, leadReview, afReview]);

  // ── Grouped investigation report ──
  const investigationGroups = useMemo(() => {
    if (!investigationReport) return [];
    return buildGroups(investigationReport, INVESTIGATION_GROUPS);
  }, [investigationReport]);

  // ── Grouped lead review ──
  const leadReviewGroups = useMemo(() => {
    if (!leadReview) return [];
    return buildGroups(leadReview, LEAD_REVIEW_GROUPS);
  }, [leadReview]);

  // ── AF final result config ──
  const afResultConfig = afReview?.final_result
    ? FINAL_RESULT_CONFIG[afReview.final_result]
    : null;

  // ── Status badge config ──
  const statusBadgeClass = useMemo(() => {
    const s = caseSummary?.status ?? "";
    if (s === "CLOSED")
      return "bg-emerald-100 text-emerald-700 hover:bg-emerald-100";
    if (s === "ON_AF_REVIEW")
      return "bg-orange-100 text-orange-700 hover:bg-orange-100";
    if (s === "ON_LEAD_REVIEW")
      return "bg-violet-100 text-violet-700 hover:bg-violet-100";
    if (s === "RETURNED_TO_INVESTIGATOR")
      return "bg-amber-100 text-amber-700 hover:bg-amber-100";
    if (s === "INVESTIGATION")
      return "bg-blue-100 text-blue-700 hover:bg-blue-100";
    return "bg-slate-100 text-slate-600";
  }, [caseSummary?.status]);

  // ── Loading / Error ──
  if (isLoading) {
    return (
      <div className="space-y-6 p-4">
        <Skeleton className="h-14 w-64 rounded-2xl" />
        <Skeleton className="h-36 w-full rounded-3xl" />
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            <Skeleton className="h-12 w-full rounded-xl" />
            <Skeleton className="h-96 w-full rounded-3xl" />
          </div>
          <div className="lg:col-span-4">
            <Skeleton className="h-72 w-full rounded-3xl" />
          </div>
        </div>
      </div>
    );
  }

  if (isError || !detail) {
    return (
      <div className="rounded-xl border border-destructive/40 bg-destructive/5 p-6 text-sm text-destructive">
        Gagal memuat detail laporan review. Pastikan kasus ini ada dan dapat
        diakses.
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* ── Top navigation bar ── */}
      <div className="mb-6 flex items-center justify-between gap-3">
        <Button variant="ghost" className="gap-2 rounded-full" asChild>
          <Link href="/dashboard/review-history">
            <ChevronLeft className="h-4 w-4" />
            Kembali ke Daftar
          </Link>
        </Button>
        <Badge
          className={cn(
            "h-8 rounded-full px-4 text-xs font-semibold",
            statusBadgeClass,
          )}
        >
          {caseSummary?.status?.replaceAll("_", " ") ?? "—"}
        </Badge>
      </div>

      {/* ── Case identity header ── */}
      <div className="mb-6 rounded-3xl border border-border/60 bg-linear-to-br from-background via-background/80 to-primary/5 px-6 py-5 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-muted-foreground">
          Review History · Read-Only
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight">
          {caseSummary?.case_number || "UNASSIGNED CASE"}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Investigator:{" "}
          <span className="font-medium text-foreground">
            {caseSummary?.investigator_name || "—"}
          </span>
          {caseSummary?.case_type && (
            <>
              {" "}
              · Type:{" "}
              <span className="font-medium text-foreground">
                {caseSummary.case_type}
              </span>
            </>
          )}
          {caseSummary?.case_source && (
            <>
              {" "}
              · Source:{" "}
              <span className="font-medium text-foreground">
                {caseSummary.case_source}
              </span>
            </>
          )}
        </p>

        {/* ── Review chain stepper ── */}
        <div className="mt-6 rounded-2xl border border-border/50 bg-background/60 px-6 py-5">
          <p className="mb-4 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            Alur Review
          </p>
          <ReviewChainStepper steps={chainSteps} />
        </div>
      </div>

      {/* ── Main content: 2-column layout ── */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* ── LEFT: Tab viewer (8/12) ── */}
        <div className="lg:col-span-8">
          <Tabs defaultValue="investigation">
            <TabsList className="mb-6 grid h-auto w-full grid-cols-4 gap-2 bg-transparent p-0">
              <TabsTrigger
                value="investigation"
                className="h-12 rounded-xl border border-border/60 bg-background/50 text-xs sm:text-sm data-[state=active]:border-primary/30 data-[state=active]:bg-primary/5"
              >
                <ClipboardList className="mr-1.5 h-4 w-4" />
                <span className="hidden sm:inline">Investigasi</span>
                <span className="sm:hidden">Inv</span>
              </TabsTrigger>
              <TabsTrigger
                value="lead-review"
                className="h-12 rounded-xl border border-border/60 bg-background/50 text-xs sm:text-sm data-[state=active]:border-primary/30 data-[state=active]:bg-primary/5"
              >
                <Shield className="mr-1.5 h-4 w-4" />
                <span className="hidden sm:inline">Lead Review</span>
                <span className="sm:hidden">LR</span>
              </TabsTrigger>
              <TabsTrigger
                value="af-decision"
                className="h-12 rounded-xl border border-border/60 bg-background/50 text-xs sm:text-sm data-[state=active]:border-primary/30 data-[state=active]:bg-primary/5"
              >
                <ShieldAlert className="mr-1.5 h-4 w-4" />
                <span className="hidden sm:inline">AF Decision</span>
                <span className="sm:hidden">AF</span>
              </TabsTrigger>
              <TabsTrigger
                value="timeline"
                className="h-12 rounded-xl border border-border/60 bg-background/50 text-xs sm:text-sm data-[state=active]:border-primary/30 data-[state=active]:bg-primary/5"
              >
                <History className="mr-1.5 h-4 w-4" />
                <span className="hidden sm:inline">Timeline</span>
                <span className="sm:hidden">Log</span>
              </TabsTrigger>
            </TabsList>

            {/* ══ Tab 1: Investigation Report ══ */}
            <TabsContent value="investigation" className="mt-0">
              <Card className="rounded-3xl border-border/60 shadow-lg">
                <CardHeader className="border-b bg-muted/20">
                  <div className="flex items-center gap-2">
                    <ClipboardList className="h-5 w-5 text-primary" />
                    <CardTitle className="text-xl">
                      Laporan Investigasi
                    </CardTitle>
                  </div>
                  <CardDescription>
                    Hasil temuan investigator di lapangan — read only.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-5 p-6">
                  {investigationGroups.length === 0 ? (
                    <EmptySection message="Laporan investigasi belum tersedia untuk kasus ini." />
                  ) : (
                    investigationGroups.map((group) => (
                      <DataGroup
                        key={group.title}
                        title={group.title}
                        entries={group.entries}
                      />
                    ))
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* ══ Tab 2: Lead Review ══ */}
            <TabsContent value="lead-review" className="mt-0">
              <Card className="rounded-3xl border-border/60 shadow-lg">
                <CardHeader className="border-b bg-muted/20">
                  <div className="flex items-center gap-2">
                    <Shield className="h-5 w-5 text-violet-500" />
                    <CardTitle className="text-xl">Lead Review</CardTitle>
                  </div>
                  <CardDescription>
                    Hasil validasi dan keputusan Lead Security — read only.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-5 p-6">
                  {leadReviewGroups.length === 0 ? (
                    <EmptySection message="Lead review belum dilakukan untuk kasus ini." />
                  ) : (
                    leadReviewGroups.map((group) => (
                      <DataGroup
                        key={group.title}
                        title={group.title}
                        entries={group.entries}
                      />
                    ))
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* ══ Tab 3: AF Decision ══ */}
            <TabsContent value="af-decision" className="mt-0">
              <Card className="rounded-3xl border-border/60 shadow-lg">
                <CardHeader className="border-b bg-muted/20">
                  <div className="flex items-center gap-2">
                    <ShieldAlert className="h-5 w-5 text-orange-500" />
                    <CardTitle className="text-xl">
                      Keputusan Anti Fraud
                    </CardTitle>
                  </div>
                  <CardDescription>
                    Putusan akhir dari Anti Fraud — read only.
                  </CardDescription>
                </CardHeader>
                <CardContent className="p-6">
                  {!afReview ? (
                    <EmptySection message="Keputusan Anti Fraud belum ditetapkan untuk kasus ini." />
                  ) : (
                    <div className="space-y-5">
                      {/* ── Result highlight card ── */}
                      {afResultConfig && (
                        <div
                          className={cn(
                            "flex items-center gap-4 rounded-2xl border p-5",
                            afReview.final_result === "FRAUD_CONFIRMED" &&
                              "border-rose-200 bg-rose-50 dark:border-rose-900/40 dark:bg-rose-950/20",
                            afReview.final_result === "VIOLATION_CONFIRMED" &&
                              "border-amber-200 bg-amber-50 dark:border-amber-900/40 dark:bg-amber-950/20",
                            afReview.final_result === "NO_VIOLATION" &&
                              "border-emerald-200 bg-emerald-50 dark:border-emerald-900/40 dark:bg-emerald-950/20",
                            afReview.final_result === "INSUFFICIENT_EVIDENCE" &&
                              "border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900/30",
                          )}
                        >
                          <div
                            className={cn(
                              "flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2",
                              afResultConfig.badgeClass,
                            )}
                          >
                            {afResultConfig.icon}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                              Final Result
                            </p>
                            <p className="mt-0.5 text-lg font-bold">
                              {afResultConfig.label}
                            </p>
                            <p className="mt-1 text-xs text-muted-foreground">
                              Ditetapkan pada{" "}
                              {formatDateSafe(
                                afReview.created_at,
                                "dd MMM yyyy HH:mm",
                              )}
                            </p>
                          </div>
                          <span
                            className={cn(
                              "hidden rounded-full px-3 py-1 text-xs font-semibold sm:inline-block",
                              afResultConfig.badgeClass,
                            )}
                          >
                            {afReview.final_result.replaceAll("_", " ")}
                          </span>
                        </div>
                      )}

                      <Separator />

                      {/* ── AF review detail fields ── */}
                      <div className="grid gap-3 md:grid-cols-2">
                        {(
                          [
                            ["Remark", afReview.remark],
                            ["Review Date", afReview.review_date],
                            ["Created At", afReview.created_at],
                          ] as Array<[string, string | null | undefined]>
                        ).map(([label, val]) =>
                          val ? (
                            <DataCard key={label} label={label} value={val} />
                          ) : null,
                        )}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* ══ Tab 4: Timeline ══ */}
            <TabsContent value="timeline" className="mt-0">
              <Card className="rounded-3xl border-border/60 shadow-lg">
                <CardHeader className="border-b bg-muted/20">
                  <div className="flex items-center gap-2">
                    <History className="h-5 w-5 text-primary" />
                    <CardTitle className="text-xl">Case Timeline</CardTitle>
                  </div>
                  <CardDescription>
                    Kronologi seluruh aktivitas kasus dari awal hingga selesai.
                  </CardDescription>
                </CardHeader>
                <CardContent className="p-6">
                  <CaseTimelineVertical events={timeline} />
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>

        {/* ── RIGHT: Sticky summary sidebar (4/12) ── */}
        <div className="lg:col-span-4">
          <div className="sticky top-6 space-y-4">
            {/* Case Summary card */}
            <Card className="rounded-3xl border-2 border-primary/20 shadow-xl">
              <CardHeader className="bg-primary/5 pb-4 pt-6">
                <div className="flex items-center gap-2">
                  <BookOpen className="h-5 w-5 text-primary" />
                  <CardTitle className="text-base">Ringkasan Kasus</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="space-y-3 p-5">
                <SummaryRow
                  label="Case Number"
                  value={caseSummary?.case_number || "UNASSIGNED"}
                  highlight
                />
                <SummaryRow label="Status" value={caseSummary?.status} />
                <SummaryRow label="Case Type" value={caseSummary?.case_type} />
                <SummaryRow
                  label="Case Label"
                  value={caseSummary?.case_label}
                />
                <SummaryRow
                  label="Case Level"
                  value={caseSummary?.case_level}
                />
                <SummaryRow
                  label="Case Source"
                  value={caseSummary?.case_source}
                />
                <SummaryRow
                  label="Investigator"
                  value={caseSummary?.investigator_name}
                />
                <SummaryRow
                  label="Investigator Email"
                  value={caseSummary?.investigator_email}
                />
              </CardContent>
            </Card>

            {/* Review completeness card */}
            <Card className="rounded-3xl border-border/60 shadow-md">
              <CardHeader className="pb-4 pt-5">
                <CardTitle className="text-base">Kelengkapan Review</CardTitle>
                <CardDescription>
                  Status tiap tahap review kasus ini.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 p-5 pt-0">
                {/* Investigation */}
                <div className="flex items-center justify-between rounded-xl border border-border/50 bg-muted/20 px-4 py-3">
                  <div className="flex items-center gap-2.5">
                    <ClipboardList className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm font-medium">Investigasi</span>
                  </div>
                  {investigationReport ? (
                    <span className="flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                      <CheckCircle2 className="h-3 w-3" /> Done
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold text-muted-foreground">
                      <Circle className="h-3 w-3" /> Pending
                    </span>
                  )}
                </div>

                {/* Lead Review */}
                <div className="flex items-center justify-between rounded-xl border border-border/50 bg-muted/20 px-4 py-3">
                  <div className="flex items-center gap-2.5">
                    <Shield className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm font-medium">Lead Review</span>
                  </div>
                  {caseSummary?.status === "RETURNED_TO_INVESTIGATOR" ? (
                    <span className="flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
                      <RotateCcw className="h-3 w-3" /> Returned
                    </span>
                  ) : leadReview ? (
                    <span className="flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                      <CheckCircle2 className="h-3 w-3" /> Done
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold text-muted-foreground">
                      <Circle className="h-3 w-3" /> Pending
                    </span>
                  )}
                </div>

                {/* AF Decision */}
                <div className="flex items-center justify-between rounded-xl border border-border/50 bg-muted/20 px-4 py-3">
                  <div className="flex items-center gap-2.5">
                    <ShieldAlert className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm font-medium">AF Decision</span>
                  </div>
                  {afReview ? (
                    <span
                      className={cn(
                        "flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold",
                        afResultConfig?.badgeClass ??
                          "bg-emerald-100 text-emerald-700",
                      )}
                    >
                      <CheckCircle2 className="h-3 w-3" />
                      {afResultConfig?.label ?? "Done"}
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold text-muted-foreground">
                      <Circle className="h-3 w-3" /> Pending
                    </span>
                  )}
                </div>

                {/* Progress bar */}
                <div className="mt-2 space-y-1.5">
                  {(() => {
                    const done = [
                      !!investigationReport,
                      !!leadReview,
                      !!afReview,
                    ].filter(Boolean).length;
                    const pct = Math.round((done / 3) * 100);
                    return (
                      <>
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                          <span>Progress keseluruhan</span>
                          <span className="font-semibold text-foreground">
                            {done}/3 tahap
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                          <div
                            className={cn(
                              "h-full rounded-full transition-all duration-500",
                              pct === 100
                                ? "bg-emerald-500"
                                : pct >= 50
                                  ? "bg-primary"
                                  : "bg-amber-400",
                            )}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </>
                    );
                  })()}
                </div>
              </CardContent>
            </Card>

            {/* Quick jump hint */}
            <div className="rounded-2xl border border-border/40 bg-muted/10 p-4 text-xs text-muted-foreground">
              <p className="font-semibold text-foreground">Tips</p>
              <p className="mt-1">
                Gunakan tab di kiri untuk berpindah antara laporan investigasi,
                hasil lead review, keputusan AF, dan timeline lengkap kasus.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
