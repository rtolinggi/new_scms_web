"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  ArrowLeft,
  Save,
  Send,
  Pencil,
  X,
  ClipboardList,
  CheckCircle2,
  Clock,
} from "lucide-react";

import { investigationReportService } from "@/services/investigation-report-service";
import type {
  InvestigationReport,
  UpdateInvestigationReportRequest,
} from "@/types/investigation-report";
import { useAuthStore } from "@/store/auth-store";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

function parseTriState(val: string): boolean | null {
  if (val === "true") return true;
  if (val === "false") return false;
  return null;
}

function boolToTriState(val: boolean | null | undefined): string {
  if (val === true) return "true";
  if (val === false) return "false";
  return "unknown";
}

function BoolBadge({ value }: { value: boolean | null | undefined }) {
  if (value === true)
    return (
      <Badge variant="outline" className="text-green-700 border-green-400">
        Yes
      </Badge>
    );
  if (value === false)
    return (
      <Badge variant="outline" className="text-red-600 border-red-400">
        No
      </Badge>
    );
  return <span className="text-muted-foreground text-sm">—</span>;
}

function InfoRow({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
        {label}
      </dt>
      <dd className="text-sm">{children}</dd>
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <div className="mb-4">
      <h3 className="text-sm font-semibold text-foreground uppercase tracking-wide">
        {children}
      </h3>
      <Separator className="mt-2" />
    </div>
  );
}

function formatDateTime(val?: string | null) {
  if (!val) return "—";
  return new Date(val).toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// Zod schema (same shape as create)
// ─────────────────────────────────────────────────────────────────────────────

const schema = z.object({
  customer_contactable: z.string().optional(),
  customer_present: z.string().optional(),
  customer_address_valid: z.string().optional(),
  customer_working: z.string().optional(),
  customer_work_address_valid: z.string().optional(),

  get_new_product: z.string().optional(),
  customer_show_product: z.string().optional(),
  product_same: z.string().optional(),

  dp_paid: z.string().optional(),
  pay_extra: z.string().optional(),

  intermediator_involved: z.string().optional(),
  info_belong_customer: z.string().optional(),
  customer_commit_loan: z.string().optional(),

  ec1_contactable: z.string().optional(),
  ec1_result: z.string().optional(),
  ec2_contactable: z.string().optional(),
  ec2_result: z.string().optional(),

  customer_statement: z.string().optional(),
  sc_statement: z.string().optional(),
  promotor_statement: z.string().optional(),
  other_statement: z.string().optional(),
  report_description: z.string().optional(),

  home_visit_result_id: z.string().optional(),
  overall_result_id: z.string().optional(),

  evidence_url: z.string().url("Must be a valid URL").optional().or(z.literal("")),
  remark: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

// ─────────────────────────────────────────────────────────────────────────────
// Sub-components
// ─────────────────────────────────────────────────────────────────────────────

interface TriSelectProps {
  label: string;
  name: keyof FormValues;
  control: ReturnType<typeof useForm<FormValues>>["control"];
}

function TriSelect({ label, name, control }: TriSelectProps) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel>{label}</FormLabel>
          <Select
            value={(field.value as string) ?? "unknown"}
            onValueChange={field.onChange}
          >
            <FormControl>
              <SelectTrigger>
                <SelectValue placeholder="Select…" />
              </SelectTrigger>
            </FormControl>
            <SelectContent>
              <SelectItem value="unknown">— Not set</SelectItem>
              <SelectItem value="true">Yes</SelectItem>
              <SelectItem value="false">No</SelectItem>
            </SelectContent>
          </Select>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Read-only view
// ─────────────────────────────────────────────────────────────────────────────

function ReportView({ report }: { report: InvestigationReport }) {
  return (
    <div className="space-y-6">
      {/* Customer Visit Findings */}
      <Card>
        <CardHeader>
          <CardTitle>Customer Visit Findings</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <InfoRow label="Customer Contactable">
              <BoolBadge value={report.customer_contactable} />
            </InfoRow>
            <InfoRow label="Customer Present">
              <BoolBadge value={report.customer_present} />
            </InfoRow>
            <InfoRow label="Address Valid">
              <BoolBadge value={report.customer_address_valid} />
            </InfoRow>
            <InfoRow label="Customer Working">
              <BoolBadge value={report.customer_working} />
            </InfoRow>
            <InfoRow label="Work Address Valid">
              <BoolBadge value={report.customer_work_address_valid} />
            </InfoRow>
          </dl>
        </CardContent>
      </Card>

      {/* Product Verification */}
      <Card>
        <CardHeader>
          <CardTitle>Product Verification</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <InfoRow label="Get New Product">
              <BoolBadge value={report.get_new_product} />
            </InfoRow>
            <InfoRow label="Customer Showed Product">
              <BoolBadge value={report.customer_show_product} />
            </InfoRow>
            <InfoRow label="Product Same as Listed">
              <BoolBadge value={report.product_same} />
            </InfoRow>
          </dl>
        </CardContent>
      </Card>

      {/* Financial & Intermediary */}
      <Card>
        <CardHeader>
          <CardTitle>Financial &amp; Intermediary</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <InfoRow label="Down Payment Paid">
              <BoolBadge value={report.dp_paid} />
            </InfoRow>
            <InfoRow label="Paid Extra Fees">
              <BoolBadge value={report.pay_extra} />
            </InfoRow>
            <InfoRow label="Intermediator Involved">
              <BoolBadge value={report.intermediator_involved} />
            </InfoRow>
            <InfoRow label="Info Belongs to Customer">
              <BoolBadge value={report.info_belong_customer} />
            </InfoRow>
            <InfoRow label="Customer Commits to Loan">
              <BoolBadge value={report.customer_commit_loan} />
            </InfoRow>
          </dl>
        </CardContent>
      </Card>

      {/* Emergency Contacts */}
      <Card>
        <CardHeader>
          <CardTitle>Emergency Contacts</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-6 sm:grid-cols-2">
            <dl className="space-y-3">
              <SectionTitle>Emergency Contact 1</SectionTitle>
              <InfoRow label="EC1 Contactable">
                <BoolBadge value={report.ec1_contactable} />
              </InfoRow>
              <InfoRow label="EC1 Result">
                <p className="whitespace-pre-wrap text-sm">
                  {report.ec1_result ?? "—"}
                </p>
              </InfoRow>
            </dl>
            <dl className="space-y-3">
              <SectionTitle>Emergency Contact 2</SectionTitle>
              <InfoRow label="EC2 Contactable">
                <BoolBadge value={report.ec2_contactable} />
              </InfoRow>
              <InfoRow label="EC2 Result">
                <p className="whitespace-pre-wrap text-sm">
                  {report.ec2_result ?? "—"}
                </p>
              </InfoRow>
            </dl>
          </div>
        </CardContent>
      </Card>

      {/* Statements */}
      <Card>
        <CardHeader>
          <CardTitle>Statements &amp; Description</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-5 sm:grid-cols-2">
            <InfoRow label="Customer Statement">
              <p className="whitespace-pre-wrap text-sm">
                {report.customer_statement ?? "—"}
              </p>
            </InfoRow>
            <InfoRow label="SC Statement">
              <p className="whitespace-pre-wrap text-sm">
                {report.sc_statement ?? "—"}
              </p>
            </InfoRow>
            <InfoRow label="Promotor Statement">
              <p className="whitespace-pre-wrap text-sm">
                {report.promotor_statement ?? "—"}
              </p>
            </InfoRow>
            <InfoRow label="Other Statement">
              <p className="whitespace-pre-wrap text-sm">
                {report.other_statement ?? "—"}
              </p>
            </InfoRow>
            <div className="sm:col-span-2">
              <InfoRow label="Report Description">
                <p className="whitespace-pre-wrap text-sm">
                  {report.report_description ?? "—"}
                </p>
              </InfoRow>
            </div>
            <div className="sm:col-span-2">
              <InfoRow label="Evidence Link / URL">
                {report.evidence_url ? (
                  <a
                    href={report.evidence_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-primary hover:underline break-all block"
                  >
                    {report.evidence_url}
                  </a>
                ) : (
                  <p className="text-sm">—</p>
                )}
              </InfoRow>
            </div>
          </dl>
        </CardContent>
      </Card>

      {/* Results & Conclusion */}
      <Card>
        <CardHeader>
          <CardTitle>Results &amp; Conclusion</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-4 sm:grid-cols-2">
            <InfoRow label="Home Visit Result">
              {report.home_visit_result ? (
                <Badge variant="secondary">{report.home_visit_result}</Badge>
              ) : (
                "—"
              )}
            </InfoRow>
            <InfoRow label="Overall Result">
              {report.overall_result ? (
                <Badge variant="secondary">{report.overall_result}</Badge>
              ) : (
                "—"
              )}
            </InfoRow>
            <div className="sm:col-span-2">
              <InfoRow label="Remark">
                <p className="whitespace-pre-wrap text-sm">
                  {report.remark ?? "—"}
                </p>
              </InfoRow>
            </div>
          </dl>
        </CardContent>
      </Card>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Edit form
// ─────────────────────────────────────────────────────────────────────────────

interface ReportEditFormProps {
  report: InvestigationReport;
  onCancel: () => void;
  onSaved: () => void;
}

function ReportEditForm({ report, onCancel, onSaved }: ReportEditFormProps) {
  const queryClient = useQueryClient();

  const { data: masterDataRes, isLoading: masterLoading } = useQuery({
    queryKey: ["investigation-master-data"],
    queryFn: () => investigationReportService.getMasterData(),
    staleTime: 10 * 60 * 1000,
  });
  const homeVisitResults = masterDataRes?.data?.home_visit_results ?? [];
  const overallResults = masterDataRes?.data?.overall_results ?? [];

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      customer_contactable: boolToTriState(report.customer_contactable),
      customer_present: boolToTriState(report.customer_present),
      customer_address_valid: boolToTriState(report.customer_address_valid),
      customer_working: boolToTriState(report.customer_working),
      customer_work_address_valid: boolToTriState(
        report.customer_work_address_valid,
      ),
      get_new_product: boolToTriState(report.get_new_product),
      customer_show_product: boolToTriState(report.customer_show_product),
      product_same: boolToTriState(report.product_same),
      dp_paid: boolToTriState(report.dp_paid),
      pay_extra: boolToTriState(report.pay_extra),
      intermediator_involved: boolToTriState(report.intermediator_involved),
      info_belong_customer: boolToTriState(report.info_belong_customer),
      customer_commit_loan: boolToTriState(report.customer_commit_loan),
      ec1_contactable: boolToTriState(report.ec1_contactable),
      ec1_result: report.ec1_result ?? "",
      ec2_contactable: boolToTriState(report.ec2_contactable),
      ec2_result: report.ec2_result ?? "",
      customer_statement: report.customer_statement ?? "",
      sc_statement: report.sc_statement ?? "",
      promotor_statement: report.promotor_statement ?? "",
      other_statement: report.other_statement ?? "",
      report_description: report.report_description ?? "",
      evidence_url: report.evidence_url ?? "",
      home_visit_result_id: report.home_visit_result_id ?? "none",
      overall_result_id: report.overall_result_id ?? "none",
      remark: report.remark ?? "",
    },
  });

  const mutation = useMutation({
    mutationFn: (payload: UpdateInvestigationReportRequest) =>
      investigationReportService.updateReport(report.id, payload),
    onSuccess: (response) => {
      if (response.success) {
        toast.success("Report updated successfully.");
        queryClient.invalidateQueries({
          queryKey: ["investigation-report", report.id],
        });
        onSaved();
      } else {
        toast.error(response.message ?? "Failed to update report");
      }
    },
    onError: (err: unknown) => {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? "Failed to update report";
      toast.error(msg);
    },
  });

  function onSubmit(values: FormValues) {
    const payload: UpdateInvestigationReportRequest = {
      case_id: report.case_id,
      customer_contactable: parseTriState(
        values.customer_contactable ?? "unknown",
      ),
      customer_present: parseTriState(values.customer_present ?? "unknown"),
      customer_address_valid: parseTriState(
        values.customer_address_valid ?? "unknown",
      ),
      customer_working: parseTriState(values.customer_working ?? "unknown"),
      customer_work_address_valid: parseTriState(
        values.customer_work_address_valid ?? "unknown",
      ),
      get_new_product: parseTriState(values.get_new_product ?? "unknown"),
      customer_show_product: parseTriState(
        values.customer_show_product ?? "unknown",
      ),
      product_same: parseTriState(values.product_same ?? "unknown"),
      dp_paid: parseTriState(values.dp_paid ?? "unknown"),
      pay_extra: parseTriState(values.pay_extra ?? "unknown"),
      intermediator_involved: parseTriState(
        values.intermediator_involved ?? "unknown",
      ),
      info_belong_customer: parseTriState(
        values.info_belong_customer ?? "unknown",
      ),
      customer_commit_loan: parseTriState(
        values.customer_commit_loan ?? "unknown",
      ),
      ec1_contactable: parseTriState(values.ec1_contactable ?? "unknown"),
      ec1_result: values.ec1_result?.trim() || null,
      ec2_contactable: parseTriState(values.ec2_contactable ?? "unknown"),
      ec2_result: values.ec2_result?.trim() || null,
      customer_statement: values.customer_statement?.trim() || null,
      sc_statement: values.sc_statement?.trim() || null,
      promotor_statement: values.promotor_statement?.trim() || null,
      other_statement: values.other_statement?.trim() || null,
      report_description: values.report_description?.trim() || null,
      evidence_url: values.evidence_url?.trim() || null,
      home_visit_result_id: (values.home_visit_result_id && values.home_visit_result_id !== "none") ? values.home_visit_result_id : null,
      overall_result_id: (values.overall_result_id && values.overall_result_id !== "none") ? values.overall_result_id : null,
      remark: values.remark?.trim() || null,
    };
    mutation.mutate(payload);
  }

  const isPending = mutation.isPending;

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        {/* Customer Visit Findings */}
        <Card>
          <CardHeader>
            <CardTitle>Customer Visit Findings</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <TriSelect
              label="Customer Contactable"
              name="customer_contactable"
              control={form.control}
            />
            <TriSelect
              label="Customer Present at Address"
              name="customer_present"
              control={form.control}
            />
            <TriSelect
              label="Customer Address Valid"
              name="customer_address_valid"
              control={form.control}
            />
            <TriSelect
              label="Customer Currently Working"
              name="customer_working"
              control={form.control}
            />
            <TriSelect
              label="Customer Work Address Valid"
              name="customer_work_address_valid"
              control={form.control}
            />
          </CardContent>
        </Card>

        {/* Product Verification */}
        <Card>
          <CardHeader>
            <CardTitle>Product Verification</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <TriSelect
              label="Get New Product"
              name="get_new_product"
              control={form.control}
            />
            <TriSelect
              label="Customer Showed Product"
              name="customer_show_product"
              control={form.control}
            />
            <TriSelect
              label="Product Same as Listed"
              name="product_same"
              control={form.control}
            />
          </CardContent>
        </Card>

        {/* Financial & Intermediary */}
        <Card>
          <CardHeader>
            <CardTitle>Financial &amp; Intermediary</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <TriSelect
              label="Down Payment Paid"
              name="dp_paid"
              control={form.control}
            />
            <TriSelect
              label="Paid Extra Fees"
              name="pay_extra"
              control={form.control}
            />
            <TriSelect
              label="Intermediator Involved"
              name="intermediator_involved"
              control={form.control}
            />
            <TriSelect
              label="Info Belongs to Customer"
              name="info_belong_customer"
              control={form.control}
            />
            <TriSelect
              label="Customer Commits to Loan"
              name="customer_commit_loan"
              control={form.control}
            />
          </CardContent>
        </Card>

        {/* Emergency Contacts */}
        <Card>
          <CardHeader>
            <CardTitle>Emergency Contacts</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-6 sm:grid-cols-2">
            <div className="space-y-4">
              <SectionTitle>Emergency Contact 1</SectionTitle>
              <TriSelect
                label="EC1 Contactable"
                name="ec1_contactable"
                control={form.control}
              />
              <FormField
                control={form.control}
                name="ec1_result"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>EC1 Result / Notes</FormLabel>
                    <FormControl>
                      <Textarea
                        rows={3}
                        placeholder="EC1 outcome…"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <div className="space-y-4">
              <SectionTitle>Emergency Contact 2</SectionTitle>
              <TriSelect
                label="EC2 Contactable"
                name="ec2_contactable"
                control={form.control}
              />
              <FormField
                control={form.control}
                name="ec2_result"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>EC2 Result / Notes</FormLabel>
                    <FormControl>
                      <Textarea
                        rows={3}
                        placeholder="EC2 outcome…"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </CardContent>
        </Card>

        {/* Statements */}
        <Card>
          <CardHeader>
            <CardTitle>Statements &amp; Description</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              {(
                [
                  ["customer_statement", "Customer Statement"],
                  ["sc_statement", "SC Statement"],
                  ["promotor_statement", "Promotor Statement"],
                  ["other_statement", "Other Statement"],
                ] as const
              ).map(([fieldName, label]) => (
                <FormField
                  key={fieldName}
                  control={form.control}
                  name={fieldName}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{label}</FormLabel>
                      <FormControl>
                        <Textarea
                          rows={4}
                          placeholder={`${label}…`}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              ))}
            </div>
            <FormField
              control={form.control}
              name="report_description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Report Description</FormLabel>
                  <FormControl>
                    <Textarea
                      rows={6}
                      placeholder="Comprehensive investigation narrative…"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="evidence_url"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Evidence Link / URL</FormLabel>
                  <FormControl>
                    <Input
                      type="url"
                      placeholder="https://drive.google.com/..."
                      {...(field as any)}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </CardContent>
        </Card>

        {/* Results & Conclusion */}
        <Card>
          <CardHeader>
            <CardTitle>Results &amp; Conclusion</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-6 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="home_visit_result_id"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Home Visit Result</FormLabel>
                  <Select
                    value={field.value ?? ""}
                    onValueChange={field.onChange}
                    disabled={masterLoading}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue
                          placeholder={
                            masterLoading ? "Loading…" : "Select result…"
                          }
                        />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="none">— None</SelectItem>
                      {homeVisitResults.map((item) => (
                        <SelectItem key={item.id} value={item.id}>
                          {item.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="overall_result_id"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Overall Result</FormLabel>
                  <Select
                    value={field.value ?? ""}
                    onValueChange={field.onChange}
                    disabled={masterLoading}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue
                          placeholder={
                            masterLoading ? "Loading…" : "Select result…"
                          }
                        />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="none">— None</SelectItem>
                      {overallResults.map((item) => (
                        <SelectItem key={item.id} value={item.id}>
                          {item.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="remark"
              render={({ field }) => (
                <FormItem className="sm:col-span-2">
                  <FormLabel>Remark</FormLabel>
                  <FormControl>
                    <Textarea
                      rows={3}
                      placeholder="Additional notes…"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </CardContent>
        </Card>

        {/* Action bar */}
        <div className="flex items-center justify-end gap-3 pb-8">
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={isPending}
          >
            <X className="h-4 w-4 mr-1" />
            Cancel
          </Button>
          <Button type="submit" disabled={isPending} className="gap-2 min-w-36">
            {isPending ? (
              <>
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                Saving…
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                Save Changes
              </>
            )}
          </Button>
        </div>
      </form>
    </Form>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main page
// ─────────────────────────────────────────────────────────────────────────────

export default function InvestigationReportDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { hasPermission } = useAuthStore();

  const canEdit = hasPermission("investigation.update");
  const canSubmit = hasPermission("investigation.submit");

  const [isEditing, setIsEditing] = useState(false);

  const {
    data: detailRes,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["investigation-report", params.id],
    queryFn: () => investigationReportService.getReportById(params.id),
    enabled: !!params.id,
  });

  const report = detailRes?.data;

  // ── Submit mutation ───────────────────────────────────────────────────────
  const submitMutation = useMutation({
    mutationFn: () => investigationReportService.submitReport(params.id),
    onSuccess: (response) => {
      if (response.success) {
        toast.success(
          "Report submitted successfully! Case is now pending Lead Security review.",
        );
        queryClient.invalidateQueries({
          queryKey: ["investigation-report", params.id],
        });
        queryClient.invalidateQueries({ queryKey: ["investigation-reports"] });
      } else {
        toast.error(response.message ?? "Failed to submit report");
      }
    },
    onError: (err: unknown) => {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? "Failed to submit report";
      toast.error(msg);
    },
  });

  // ─────────────────────────────────────────────────────────────────────────
  // Loading / error states
  if (isLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-muted border-t-primary" />
          <p className="text-sm text-muted-foreground">
            Loading investigation report…
          </p>
        </div>
      </div>
    );
  }

  if (error || !report) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4">
        <ClipboardList className="h-14 w-14 text-muted-foreground" />
        <h2 className="text-xl font-semibold">Report not found</h2>
        <p className="text-muted-foreground text-sm">
          The investigation report you are looking for does not exist or could
          not be loaded.
        </p>
        <Link href="/dashboard/investigation-reports">
          <Button variant="outline" className="gap-2 mt-2">
            <ArrowLeft className="h-4 w-4" />
            Back to Reports
          </Button>
        </Link>
      </div>
    );
  }

  const isSubmitted = report.status === "SUBMITTED";
  const isDraft = report.status === "DRAFT";

  // ─────────────────────────────────────────────────────────────────────────
  // Render
  // ─────────────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* ── Page header ─────────────────────────────────────────────── */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-4">
          <Link href="/dashboard/investigation-reports">
            <Button variant="outline" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              Investigation Report
            </h1>
            <p className="text-muted-foreground text-sm mt-0.5">
              Case:{" "}
              <span className="font-mono font-medium text-foreground">
                {report.case_number ?? report.case_id}
              </span>
            </p>
          </div>
        </div>

        {/* Status + action buttons */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Status badge */}
          {isSubmitted ? (
            <Badge className="gap-1 bg-green-600 hover:bg-green-700 text-white px-3 py-1">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Submitted
            </Badge>
          ) : (
            <Badge variant="secondary" className="gap-1 px-3 py-1">
              <Clock className="h-3.5 w-3.5" />
              Draft
            </Badge>
          )}

          {/* Edit button — only for DRAFT reports with permission */}
          {isDraft && canEdit && !isEditing && (
            <Button
              variant="outline"
              size="sm"
              className="gap-1"
              onClick={() => setIsEditing(true)}
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit
            </Button>
          )}

          {/* Submit button — only for DRAFT reports with permission */}
          {isDraft && canSubmit && !isEditing && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  size="sm"
                  className="gap-1"
                  disabled={submitMutation.isPending}
                >
                  {submitMutation.isPending ? (
                    <>
                      <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                      Submitting…
                    </>
                  ) : (
                    <>
                      <Send className="h-3.5 w-3.5" />
                      Submit for Review
                    </>
                  )}
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>
                    Submit Investigation Report?
                  </AlertDialogTitle>
                  <AlertDialogDescription>
                    Once submitted, this report{" "}
                    <strong>cannot be edited</strong>. The case status will
                    change to <strong>ON_LEAD_REVIEW</strong> and Lead Security
                    will be notified to begin their review.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() => submitMutation.mutate()}
                    className="bg-primary"
                  >
                    Yes, Submit Report
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>
      </div>

      {/* ── Case Status Timeline ────────────────────────────────────── */}
      <Card>
        <CardContent className="pt-6">
          <div className="relative flex justify-between items-center w-full">
            <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-muted -translate-y-1/2 z-0" />

            {(
              [
                ["NEW", "New"],
                ["MAPPED", "Mapped"],
                ["INVESTIGATION", "Investigation"],
                ["ON_LEAD_REVIEW", "Lead Review"],
                ["ON_AF_REVIEW", "AF Review"],
                ["CLOSED", "Closed"],
              ] as const
            ).map(([statusKey, label], idx) => {
              // Simple heuristic to determine "past" or "current" states.
              // We rely on the case_status which we actually don't have deeply populated in report,
              // but we can imply from report status if case_status is missing. 
              // Wait, the API response for 'getReportById' provides `report` but not full `case`. 
              // We will just use `report.status` (DRAFT/SUBMITTED/REVIEW/etc) as a rough proxy.

              let currentIdx = 0;
              // Map report status to timeline index
              if (report.status === "DRAFT") currentIdx = 2; // INVESTIGATION
              else if (report.status === "SUBMITTED") currentIdx = 3; // ON_LEAD_REVIEW
              else if (report.status === "LEAD_APPROVED") currentIdx = 4; // ON_AF_REVIEW
              else if (report.status === "AF_APPROVED") currentIdx = 5; // CLOSED
              else if (report.status === "LEAD_REJECTED" || report.status === "AF_REJECTED") currentIdx = 2; // BACK TO INVESTIGATION

              const isPast = idx < currentIdx;
              const isCurrent = idx === currentIdx;

              return (
                <div key={statusKey} className="relative z-10 flex flex-col items-center gap-2">
                  <div
                    className={`w-6 h-6 rounded-full flex items-center justify-center border-2 ${isPast
                      ? "bg-primary border-primary text-primary-foreground"
                      : isCurrent
                        ? "bg-background border-primary text-primary"
                        : "bg-background border-muted text-muted-foreground"
                      }`}
                  >
                    {isPast ? <CheckCircle2 className="w-3 h-3" /> : <span className="w-2 h-2 rounded-full bg-current" />}
                  </div>
                  <span
                    className={`text-[10px] uppercase font-semibold tracking-wider ${isPast || isCurrent ? "text-foreground" : "text-muted-foreground"
                      }`}
                  >
                    {label}
                  </span>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* ── Meta info card ──────────────────────────────────────────── */}
      <Card>
        <CardContent className="pt-5">
          <dl className="grid gap-4 sm:grid-cols-2 md:grid-cols-4">
            <InfoRow label="Report ID">
              <span className="font-mono text-xs">{report.id}</span>
            </InfoRow>
            <InfoRow label="Investigator">
              {report.investigator_name ?? "—"}
            </InfoRow>
            <InfoRow label="Created At">
              {formatDateTime(report.created_at)}
            </InfoRow>
            {isSubmitted && (
              <InfoRow label="Submitted At">
                {formatDateTime(report.submitted_at)}
              </InfoRow>
            )}
          </dl>
        </CardContent>
      </Card>

      {/* ── Submitted banner ────────────────────────────────────────── */}
      {isSubmitted && (
        <Alert className="border-green-300 bg-green-50 dark:bg-green-950/30">
          <CheckCircle2 className="h-4 w-4 text-green-600" />
          <AlertDescription className="text-green-800 dark:text-green-200">
            This report has been submitted for Lead Security review on{" "}
            <strong>{formatDateTime(report.submitted_at)}</strong>. No further
            edits are allowed.
          </AlertDescription>
        </Alert>
      )}

      {/* ── Report content — edit mode or view mode ──────────────────── */}
      {isEditing ? (
        <ReportEditForm
          report={report}
          onCancel={() => setIsEditing(false)}
          onSaved={() => setIsEditing(false)}
        />
      ) : (
        <ReportView report={report} />
      )}
    </div>
  );
}
