"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  BadgeCheck,
  CheckCircle2,
  ChevronLeft,
  ClipboardList,
  ExternalLink,
  FileSearch,
  History,
  Link2,
  Save,
  Shield,
  ShieldAlert,
  User,
} from "lucide-react";
import { toast } from "sonner";

import { afReviewService } from "@/services/af-review-service";
import { caseService } from "@/services/case-service";
import { masterDataService } from "@/services/master-data-service";
import type { AFFinalResult, AFTimelineItem } from "@/types/af-review";
import type { SubmitAFReviewRequest } from "@/types/af-review";
import { useAuthStore } from "@/store/auth-store";
import { cn, formatDateSafe } from "@/lib/utils";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";

// ─────────────────────────────────────────────
// Constants
// ─────────────────────────────────────────────

const FINAL_RESULT_OPTIONS: Array<{
  value: AFFinalResult;
  label: string;
  badgeClass: string;
  icon: React.ReactNode;
}> = [
  {
    value: "FRAUD_CONFIRMED",
    label: "Fraud Confirmed",
    badgeClass:
      "bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-400",
    icon: <ShieldAlert className="h-3.5 w-3.5" />,
  },
  {
    value: "VIOLATION_CONFIRMED",
    label: "Violation Confirmed",
    badgeClass:
      "bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400",
    icon: <AlertTriangle className="h-3.5 w-3.5" />,
  },
  {
    value: "NO_VIOLATION",
    label: "No Violation",
    badgeClass:
      "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400",
    icon: <BadgeCheck className="h-3.5 w-3.5" />,
  },
  {
    value: "INSUFFICIENT_EVIDENCE",
    label: "Insufficient Evidence",
    badgeClass:
      "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400",
    icon: <FileSearch className="h-3.5 w-3.5" />,
  },
];

const HIDDEN_RECORD_KEYS = new Set([
  "id",
  "case_id",
  "investigator_id",
  "reviewer_id",
]);

// ─────────────────────────────────────────────
// Helper functions
// ─────────────────────────────────────────────

type Primitive = string | number | boolean | null | undefined;

function toLabel(input: string): string {
  return input.replace(/_/g, " ").replace(/\b\w/g, (m) => m.toUpperCase());
}

function normalizeValue(value: unknown): string {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (Array.isArray(value)) return value.length === 0 ? "—" : value.join(", ");
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

function isUrl(value: string): boolean {
  try {
    const u = new URL(value);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

function getFinalResultOption(value: AFFinalResult) {
  return FINAL_RESULT_OPTIONS.find((o) => o.value === value);
}

// ─────────────────────────────────────────────
// Sub-components
// ─────────────────────────────────────────────

function CaseInfoGroup({
  title,
  rows,
  icon,
}: {
  title: string;
  rows: Array<[string, Primitive]>;
  icon?: React.ReactNode;
}) {
  if (!rows.length) return null;
  return (
    <div className="rounded-2xl border border-border/60 bg-linear-to-b from-background to-muted/20 p-5">
      <div className="mb-4 flex items-center gap-2">
        {icon && <span className="text-primary">{icon}</span>}
        <h4 className="text-sm font-semibold uppercase tracking-wide text-primary">
          {title}
        </h4>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {rows.map(([k, v]) => {
          const strVal = normalizeValue(v);
          const isLink = typeof v === "string" && v && isUrl(v);
          return (
            <div
              key={k}
              className="rounded-xl border border-border/50 bg-background/80 p-3"
            >
              <p className="text-xs text-muted-foreground">{k}</p>
              {isLink ? (
                <a
                  href={v as string}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
                >
                  Open Link
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              ) : (
                <p className="mt-1 text-sm font-medium wrap-break-word">
                  {strVal}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function DynamicDataSection({
  title,
  data,
  icon,
}: {
  title: string;
  data: Record<string, unknown> | null | undefined;
  icon?: React.ReactNode;
}) {
  if (!data) {
    return (
      <div className="rounded-xl border border-border/60 bg-muted/20 p-4 text-sm text-muted-foreground">
        No data available.
      </div>
    );
  }

  const entries = Object.entries(data).filter(
    ([key]) => !HIDDEN_RECORD_KEYS.has(key),
  );

  if (!entries.length) {
    return (
      <div className="rounded-xl border border-border/60 bg-muted/20 p-4 text-sm text-muted-foreground">
        No data available.
      </div>
    );
  }

  const rows: Array<[string, Primitive]> = entries.map(([key, value]) => [
    toLabel(key),
    normalizeValue(value) as Primitive,
  ]);

  return <CaseInfoGroup title={title} rows={rows} icon={icon} />;
}

function CaseTimelineVertical({ events }: { events: AFTimelineItem[] }) {
  if (!events.length) {
    return (
      <div className="rounded-xl border border-border/60 bg-muted/20 p-4 text-sm text-muted-foreground">
        No timeline events found.
      </div>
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

// ─────────────────────────────────────────────
// Main Page
// ─────────────────────────────────────────────

export default function AFReviewDetailPage() {
  const params = useParams<{ caseId: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const caseId = Array.isArray(params.caseId)
    ? params.caseId[0]
    : params.caseId;

  const { hasPermission } = useAuthStore();
  const canSubmit = hasPermission("af_review.submit");
  const canAssignCaseNumber = hasPermission("case.assign-number");

  const [activeTab, setActiveTab] = useState("case-info");
  const [form, setForm] = useState<SubmitAFReviewRequest>({
    case_id: caseId,
    risk_category_id: "",
    risk_detail_category_id: "",
    final_result: "FRAUD_CONFIRMED",
    remark: "",
  });
  const [caseNumber, setCaseNumber] = useState("");

  // ── Queries ──
  const {
    data: detailRes,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["af-review-detail", caseId],
    queryFn: () => afReviewService.getDetail(caseId),
    enabled: Boolean(caseId),
  });

  const { data: riskCategoriesRes } = useQuery({
    queryKey: ["af-risk-categories"],
    queryFn: () => masterDataService.listRiskCategories(),
  });

  const { data: riskDetailRes } = useQuery({
    queryKey: ["af-risk-detail-categories", form.risk_category_id],
    queryFn: () =>
      masterDataService.listRiskDetailCategories(
        form.risk_category_id || undefined,
      ),
    enabled: Boolean(form.risk_category_id),
  });

  // ── Mutations ──
  const submitMutation = useMutation({
    mutationFn: () => afReviewService.submitFinalDecision(form),
    onSuccess: (res) => {
      if (res.success) {
        toast.success("Final decision submitted successfully.");
        queryClient.invalidateQueries({ queryKey: ["af-review-queue"] });
        queryClient.invalidateQueries({ queryKey: ["cases"] });
        router.push("/dashboard/af-reviews");
      } else {
        toast.error(res.message || "Failed to submit final decision");
      }
    },
    onError: (err: unknown) => {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Failed to submit final decision";
      toast.error(msg);
    },
  });

  const assignCaseNumberMutation = useMutation({
    mutationFn: () =>
      caseService.assignCaseNumber(caseId, { case_number: caseNumber }),
    onSuccess: (res) => {
      if (res.success) {
        toast.success("Case number assigned successfully.");
        queryClient.invalidateQueries({
          queryKey: ["af-review-detail", caseId],
        });
      } else {
        toast.error(res.message || "Failed to assign case number");
      }
    },
    onError: (err: unknown) => {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Failed to assign case number";
      toast.error(msg);
    },
  });

  // ── Derived data ──
  const detail = detailRes?.data;
  const caseSummary = detail?.case_summary;
  const investigationReport = detail?.investigation_report;
  const leadReview = detail?.lead_review;
  const timeline = detail?.case_timeline ?? [];
  const existingAFReview = detail?.existing_af_review;

  const riskCategories = riskCategoriesRes?.data ?? [];
  const riskDetails = riskDetailRes?.data ?? [];

  const caseNumberMissing = !caseSummary?.case_number;
  const formDisabled = !canSubmit || !!existingAFReview;

  const canSubmitForm = useMemo(() => {
    return (
      !formDisabled &&
      !!form.case_id &&
      !!form.risk_category_id &&
      !!form.risk_detail_category_id &&
      !!form.final_result &&
      form.remark.trim().length > 0
    );
  }, [form, formDisabled]);

  const selectedResultOption = getFinalResultOption(form.final_result);

  // ── Case info groups ──
  const caseInfoRows: Array<[string, Primitive]> = useMemo(
    () => [
      ["Case ID", caseSummary?.case_id],
      ["Case Number", caseSummary?.case_number || "UNASSIGNED"],
      ["Status", caseSummary?.status],
      ["Case Type", caseSummary?.case_type],
      ["Case Label", caseSummary?.case_label],
      ["Case Level", caseSummary?.case_level],
      ["Case Source", caseSummary?.case_source],
    ],
    [caseSummary],
  );

  const subjectRows: Array<[string, Primitive]> = useMemo(
    () => [
      ["User ID", caseSummary?.user_id],
      ["Listing ID", caseSummary?.listing_id],
    ],
    [caseSummary],
  );

  const investigatorRows: Array<[string, Primitive]> = useMemo(
    () => [
      ["Name", caseSummary?.investigator_name],
      ["Email", caseSummary?.investigator_email],
    ],
    [caseSummary],
  );

  // ── Loading / Error states ──
  if (isLoading) {
    return (
      <div className="p-8">
        <Skeleton className="h-150 w-full rounded-3xl" />
      </div>
    );
  }

  if (isError || !detail) {
    return (
      <div className="rounded-xl border border-destructive/40 bg-destructive/5 p-6 text-sm text-destructive">
        Failed to load anti fraud review detail.
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* ── Page Header ── */}
      <div className="mb-6 flex items-center justify-between gap-3">
        <Button variant="ghost" className="gap-2 rounded-full" asChild>
          <Link href="/dashboard/af-reviews">
            <ChevronLeft className="h-4 w-4" />
            Back to Queue
          </Link>
        </Button>
        <div className="flex items-center gap-3">
          {existingAFReview ? (
            <Badge className="h-8 rounded-full bg-emerald-100 px-4 py-0 text-emerald-700 hover:bg-emerald-100">
              <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
              DECISION SUBMITTED
            </Badge>
          ) : (
            <Badge className="h-8 rounded-full bg-amber-100 px-4 py-0 text-amber-700 hover:bg-amber-100">
              <Shield className="mr-1.5 h-3.5 w-3.5" />
              ON AF REVIEW
            </Badge>
          )}
        </div>
      </div>

      {/* ── Case title ── */}
      <div className="mb-8 rounded-3xl border border-border/60 bg-linear-to-br from-background via-background/80 to-emerald-500/5 px-6 py-5 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-muted-foreground">
          Anti Fraud · Final Decision
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight">
          {caseSummary?.case_number || "UNASSIGNED CASE"}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Status:{" "}
          <span className="font-medium text-foreground">
            {caseSummary?.status || "—"}
          </span>
          {caseSummary?.investigator_name && (
            <>
              {" "}
              · Investigator:{" "}
              <span className="font-medium text-foreground">
                {caseSummary.investigator_name}
              </span>
            </>
          )}
        </p>
      </div>

      {/* ── Already-submitted banner ── */}
      {existingAFReview && (
        <div className="mb-6 rounded-2xl border border-emerald-500/40 bg-emerald-500/5 p-5">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
            <div>
              <p className="font-semibold text-emerald-700 dark:text-emerald-300">
                Final Decision Already Submitted
              </p>
              <p className="mt-0.5 text-sm text-muted-foreground">
                This case is read-only. Result:{" "}
                <span
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold",
                    getFinalResultOption(existingAFReview.final_result)
                      ?.badgeClass,
                  )}
                >
                  {getFinalResultOption(existingAFReview.final_result)?.icon}
                  {existingAFReview.final_result.replaceAll("_", " ")}
                </span>{" "}
                · Submitted{" "}
                {formatDateSafe(
                  existingAFReview.created_at,
                  "dd MMM yyyy HH:mm",
                )}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ── Main 2-col Layout ── */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* ── LEFT: Info tabs (8/12) ── */}
        <div className="lg:col-span-8">
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="mb-6 grid h-auto w-full grid-cols-4 gap-2 bg-transparent p-0">
              <TabsTrigger
                value="case-info"
                className="h-12 rounded-xl border border-border/60 bg-background/50 text-xs sm:text-sm"
              >
                <Shield className="mr-1.5 h-4 w-4" />
                Case Info
              </TabsTrigger>
              <TabsTrigger
                value="lead-review"
                className="h-12 rounded-xl border border-border/60 bg-background/50 text-xs sm:text-sm"
              >
                <BadgeCheck className="mr-1.5 h-4 w-4" />
                Lead Review
              </TabsTrigger>
              <TabsTrigger
                value="investigation"
                className="h-12 rounded-xl border border-border/60 bg-background/50 text-xs sm:text-sm"
              >
                <ClipboardList className="mr-1.5 h-4 w-4" />
                Investigation
              </TabsTrigger>
              <TabsTrigger
                value="timeline"
                className="h-12 rounded-xl border border-border/60 bg-background/50 text-xs sm:text-sm"
              >
                <History className="mr-1.5 h-4 w-4" />
                Timeline
              </TabsTrigger>
            </TabsList>

            {/* ── Tab: Case Information ── */}
            <TabsContent value="case-info" className="mt-0">
              <Card className="rounded-3xl border-border/60 shadow-lg">
                <CardHeader className="border-b bg-muted/20">
                  <CardTitle className="text-xl">Case Information</CardTitle>
                  <CardDescription>
                    Ringkasan informasi utama kasus yang sedang diproses AF.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-5 p-6">
                  <CaseInfoGroup
                    title="Case Details"
                    icon={<Shield className="h-4 w-4" />}
                    rows={caseInfoRows}
                  />
                  <CaseInfoGroup
                    title="Subject"
                    icon={<User className="h-4 w-4" />}
                    rows={subjectRows}
                  />
                  <CaseInfoGroup
                    title="Investigator"
                    icon={<User className="h-4 w-4" />}
                    rows={investigatorRows}
                  />
                </CardContent>
              </Card>
            </TabsContent>

            {/* ── Tab: Lead Review ── */}
            <TabsContent value="lead-review" className="mt-0">
              <Card className="rounded-3xl border-border/60 shadow-lg">
                <CardHeader className="border-b bg-muted/20">
                  <CardTitle className="text-xl">Lead Review Result</CardTitle>
                  <CardDescription>
                    Putusan dan catatan dari Lead Security sebelum diteruskan ke
                    AF.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-5 p-6">
                  {leadReview && Object.keys(leadReview).length > 0 ? (
                    <DynamicDataSection
                      title="Lead Review Data"
                      data={leadReview}
                      icon={<BadgeCheck className="h-4 w-4" />}
                    />
                  ) : (
                    <div className="rounded-xl border border-border/60 bg-muted/20 p-4 text-sm text-muted-foreground">
                      No lead review data available.
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* ── Tab: Investigation Report ── */}
            <TabsContent value="investigation" className="mt-0">
              <Card className="rounded-3xl border-border/60 shadow-lg">
                <CardHeader className="border-b bg-muted/20">
                  <CardTitle className="text-xl">
                    Investigation Report
                  </CardTitle>
                  <CardDescription>
                    Laporan hasil investigasi yang disubmit oleh investigator.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-5 p-6">
                  {investigationReport &&
                  Object.keys(investigationReport).length > 0 ? (
                    <DynamicDataSection
                      title="Report Findings"
                      data={investigationReport}
                      icon={<ClipboardList className="h-4 w-4" />}
                    />
                  ) : (
                    <div className="rounded-xl border border-border/60 bg-muted/20 p-4 text-sm text-muted-foreground">
                      No investigation report data available.
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* ── Tab: Case Timeline ── */}
            <TabsContent value="timeline" className="mt-0">
              <Card className="rounded-3xl border-border/60 shadow-lg">
                <CardHeader className="border-b bg-muted/20">
                  <CardTitle className="text-xl">Case Timeline</CardTitle>
                  <CardDescription>
                    Kronologi progres kasus dari awal hingga saat ini.
                  </CardDescription>
                </CardHeader>
                <CardContent className="p-6">
                  <CaseTimelineVertical events={timeline} />
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>

        {/* ── RIGHT: Sticky form (4/12) ── */}
        <div className="lg:col-span-4">
          <div className="sticky top-6 space-y-4">
            {/* Missing case number warning */}
            {caseNumberMissing && (
              <div className="rounded-2xl border border-amber-500/40 bg-amber-500/5 p-4">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <div className="flex-1 space-y-3">
                    <div>
                      <p className="text-sm font-semibold text-amber-700 dark:text-amber-400">
                        Case Number Missing
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        Assign case number before submitting final decision.
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Input
                        placeholder="e.g. AF-2026-000123"
                        value={caseNumber}
                        onChange={(e) => setCaseNumber(e.target.value)}
                        disabled={
                          !canAssignCaseNumber ||
                          assignCaseNumberMutation.isPending
                        }
                        className="h-9 rounded-xl text-sm"
                      />
                      <Button
                        size="sm"
                        onClick={() => assignCaseNumberMutation.mutate()}
                        disabled={
                          !canAssignCaseNumber ||
                          !caseNumber.trim() ||
                          assignCaseNumberMutation.isPending
                        }
                        className="h-9 shrink-0 rounded-xl"
                      >
                        <Link2 className="mr-1.5 h-3.5 w-3.5" />
                        Assign
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Decision form card */}
            <Card className="rounded-3xl border-2 border-primary/20 bg-background/95 shadow-2xl backdrop-blur-md">
              <CardHeader className="bg-primary/5 pb-5 pt-7">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="h-5 w-5 text-primary" />
                  <CardTitle className="text-lg">Final Decision</CardTitle>
                </div>
                <CardDescription>
                  Putusan akhir Anti Fraud untuk kasus ini.
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-5 pt-6">
                {/* Risk Category */}
                <div className="space-y-2">
                  <Label className="text-sm font-semibold">
                    Risk Category
                    <span className="ml-1 text-destructive">*</span>
                  </Label>
                  <Select
                    value={form.risk_category_id}
                    onValueChange={(value) =>
                      setForm((prev) => ({
                        ...prev,
                        risk_category_id: value,
                        risk_detail_category_id: "",
                      }))
                    }
                    disabled={formDisabled}
                  >
                    <SelectTrigger className="h-11 rounded-xl">
                      <SelectValue placeholder="Select risk category" />
                    </SelectTrigger>
                    <SelectContent>
                      {riskCategories.map((item) => (
                        <SelectItem key={item.id} value={item.id}>
                          {item.code} — {item.name || "—"}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Risk Detail Category */}
                <div className="space-y-2">
                  <Label className="text-sm font-semibold">
                    Risk Detail Category
                    <span className="ml-1 text-destructive">*</span>
                  </Label>
                  <Select
                    value={form.risk_detail_category_id}
                    onValueChange={(value) =>
                      setForm((prev) => ({
                        ...prev,
                        risk_detail_category_id: value,
                      }))
                    }
                    disabled={formDisabled || !form.risk_category_id}
                  >
                    <SelectTrigger className="h-11 rounded-xl">
                      <SelectValue placeholder="Select risk detail category" />
                    </SelectTrigger>
                    <SelectContent>
                      {riskDetails.map((item) => (
                        <SelectItem key={item.id} value={item.id}>
                          {item.code} — {item.name || "—"}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Final Result */}
                <div className="space-y-2">
                  <Label className="text-sm font-semibold">
                    Final Result
                    <span className="ml-1 text-destructive">*</span>
                  </Label>
                  <Select
                    value={form.final_result}
                    onValueChange={(value) =>
                      setForm((prev) => ({
                        ...prev,
                        final_result: value as AFFinalResult,
                      }))
                    }
                    disabled={formDisabled}
                  >
                    <SelectTrigger className="h-11 rounded-xl">
                      <SelectValue placeholder="Select final result" />
                    </SelectTrigger>
                    <SelectContent>
                      {FINAL_RESULT_OPTIONS.map((item) => (
                        <SelectItem key={item.value} value={item.value}>
                          <span className="flex items-center gap-2">
                            {item.icon}
                            {item.label}
                          </span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {/* Selected result preview badge */}
                  {form.final_result && selectedResultOption && (
                    <span
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold",
                        selectedResultOption.badgeClass,
                      )}
                    >
                      {selectedResultOption.icon}
                      {selectedResultOption.label}
                    </span>
                  )}
                </div>

                {/* Remark */}
                <div className="space-y-2">
                  <Label className="text-sm font-semibold">
                    Remark
                    <span className="ml-1 text-destructive">*</span>
                  </Label>
                  <Textarea
                    placeholder="Write anti fraud final decision summary and reasoning..."
                    value={form.remark}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, remark: e.target.value }))
                    }
                    disabled={formDisabled}
                    rows={5}
                    className="resize-none rounded-xl"
                  />
                </div>

                {/* Read-only notice */}
                {!canSubmit && (
                  <div className="rounded-xl border border-border/50 bg-muted/30 p-3 text-xs text-muted-foreground">
                    You have read-only access. Contact administrator for{" "}
                    <code className="rounded bg-muted px-1 py-0.5 font-mono">
                      af_review.submit
                    </code>{" "}
                    permission.
                  </div>
                )}
              </CardContent>

              <CardFooter className="flex-col gap-3 px-6 pb-7">
                <Separator />
                <Button
                  className="h-12 w-full rounded-xl font-semibold"
                  onClick={() => submitMutation.mutate()}
                  disabled={
                    !canSubmitForm ||
                    caseNumberMissing ||
                    submitMutation.isPending
                  }
                >
                  <Save className="mr-2 h-4 w-4" />
                  {submitMutation.isPending
                    ? "Submitting..."
                    : "Submit Final Decision"}
                </Button>

                {caseNumberMissing && (
                  <p className="text-center text-xs text-amber-600">
                    Assign a case number above before submitting.
                  </p>
                )}
              </CardFooter>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
