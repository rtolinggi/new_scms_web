"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useQuery, useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowLeft, Send, Save } from "lucide-react";
import Link from "next/link";

import { investigationReportService } from "@/services/investigation-report-service";
import type { CreateInvestigationReportRequest } from "@/types/investigation-report";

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

import { Alert, AlertDescription } from "@/components/ui/alert";

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

/** Converts a tri-state select value to a boolean / null */
function parseTriState(val: string): boolean | null {
  if (val === "true") return true;
  if (val === "false") return false;
  return null;
}

/** Converts a boolean / null / undefined back to a select string */
function boolToTriState(val: boolean | null | undefined): string {
  if (val === true) return "true";
  if (val === false) return "false";
  return "unknown";
}

// ─────────────────────────────────────────────────────────────────────────────
// Zod schema
// ─────────────────────────────────────────────────────────────────────────────

const schema = z.object({
  case_id: z.string().uuid({ message: "Must be a valid UUID" }),

  // Tri-state selects stored as "true" | "false" | "unknown"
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

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <div className="mb-4">
      <h3 className="text-base font-semibold text-foreground">{children}</h3>
      <hr className="mt-2 border-border" />
    </div>
  );
}

interface TriStateFieldProps {
  label: string;
  name: keyof FormValues;
  control: ReturnType<typeof useForm<FormValues>>["control"];
}

function TriStateField({ label, name, control }: TriStateFieldProps) {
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
// Page
// ─────────────────────────────────────────────────────────────────────────────

export default function CreateInvestigationReportPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const prefillCaseId = searchParams.get("case_id") ?? "";

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      case_id: prefillCaseId,
      customer_contactable: "unknown",
      customer_present: "unknown",
      customer_address_valid: "unknown",
      customer_working: "unknown",
      customer_work_address_valid: "unknown",
      get_new_product: "unknown",
      customer_show_product: "unknown",
      product_same: "unknown",
      dp_paid: "unknown",
      pay_extra: "unknown",
      intermediator_involved: "unknown",
      info_belong_customer: "unknown",
      customer_commit_loan: "unknown",
      ec1_contactable: "unknown",
      ec2_contactable: "unknown",
      evidence_url: "",
    },
  });

  // Update case_id when URL param changes
  useEffect(() => {
    if (prefillCaseId) {
      form.setValue("case_id", prefillCaseId);
    }
  }, [prefillCaseId, form]);

  // ── Master data ──────────────────────────────────────────────────────────
  const { data: masterDataRes, isLoading: masterLoading } = useQuery({
    queryKey: ["investigation-master-data"],
    queryFn: () => investigationReportService.getMasterData(),
    staleTime: 10 * 60 * 1000,
  });
  const homeVisitResults = masterDataRes?.data?.home_visit_results ?? [];
  const overallResults = masterDataRes?.data?.overall_results ?? [];

  // ── Mutation ─────────────────────────────────────────────────────────────
  const mutation = useMutation({
    mutationFn: (payload: CreateInvestigationReportRequest) =>
      investigationReportService.createReport(payload),
    onSuccess: (response) => {
      if (response.success && response.data?.report_id) {
        toast.success("Investigation report created successfully.");
        router.push(
          `/dashboard/investigation-reports/${response.data.report_id}`,
        );
      } else {
        toast.error(response.message ?? "Failed to create report");
      }
    },
    onError: (err: unknown) => {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? "Failed to create investigation report";
      toast.error(msg);
    },
  });

  // ── Submit handler ────────────────────────────────────────────────────────
  function onSubmit(values: FormValues) {
    const payload: CreateInvestigationReportRequest = {
      case_id: values.case_id,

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

      home_visit_result_id: (values.home_visit_result_id && values.home_visit_result_id !== "none") ? values.home_visit_result_id : null,
      overall_result_id: (values.overall_result_id && values.overall_result_id !== "none") ? values.overall_result_id : null,

      evidence_url: values.evidence_url?.trim() || null,
      remark: values.remark?.trim() || null,
    };

    mutation.mutate(payload);
  }

  const isPending = mutation.isPending;

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Page header */}
      <div className="flex items-center gap-4">
        <Link href="/dashboard/investigation-reports">
          <Button variant="outline" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            New Investigation Report
          </h1>
          <p className="text-muted-foreground mt-1">
            Create an investigation report for a completed visit case
          </p>
        </div>
      </div>

      <Alert>
        <AlertDescription>
          A report can only be created if the case is in{" "}
          <strong>INVESTIGATION</strong> status and has at least one{" "}
          <strong>COMPLETED</strong> visit plan. All boolean fields are optional
          — mark them as the investigation progresses.
        </AlertDescription>
      </Alert>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          {/* ── 1. Case Information ──────────────────────────────── */}
          <Card>
            <CardHeader>
              <CardTitle>Case Information</CardTitle>
              <CardDescription>
                Enter the UUID of the case this report belongs to
              </CardDescription>
            </CardHeader>
            <CardContent>
              <FormField
                control={form.control}
                name="case_id"
                render={({ field }) => (
                  <FormItem className="max-w-lg">
                    <FormLabel>
                      Case ID <span className="text-destructive">*</span>
                    </FormLabel>
                    <FormControl>
                      <Input
                        placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
                        {...field}
                        className="font-mono"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          {/* ── 2. Customer Visit Findings ───────────────────────── */}
          <Card>
            <CardHeader>
              <CardTitle>Customer Visit Findings</CardTitle>
              <CardDescription>
                Record the results of the physical visit to the customer
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <TriStateField
                label="Customer Contactable"
                name="customer_contactable"
                control={form.control}
              />
              <TriStateField
                label="Customer Present at Address"
                name="customer_present"
                control={form.control}
              />
              <TriStateField
                label="Customer Address Valid"
                name="customer_address_valid"
                control={form.control}
              />
              <TriStateField
                label="Customer Currently Working"
                name="customer_working"
                control={form.control}
              />
              <TriStateField
                label="Customer Work Address Valid"
                name="customer_work_address_valid"
                control={form.control}
              />
            </CardContent>
          </Card>

          {/* ── 3. Product Verification ──────────────────────────── */}
          <Card>
            <CardHeader>
              <CardTitle>Product Verification</CardTitle>
              <CardDescription>
                Confirm product details with the customer during the visit
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <TriStateField
                label="Get New Product"
                name="get_new_product"
                control={form.control}
              />
              <TriStateField
                label="Customer Showed Product"
                name="customer_show_product"
                control={form.control}
              />
              <TriStateField
                label="Product Same as Listed"
                name="product_same"
                control={form.control}
              />
            </CardContent>
          </Card>

          {/* ── 4. Financial & Intermediary ──────────────────────── */}
          <Card>
            <CardHeader>
              <CardTitle>Financial & Intermediary</CardTitle>
              <CardDescription>
                Record financial findings and third-party involvement
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <TriStateField
                label="Down Payment Paid"
                name="dp_paid"
                control={form.control}
              />
              <TriStateField
                label="Paid Extra Fees"
                name="pay_extra"
                control={form.control}
              />
              <TriStateField
                label="Intermediator Involved"
                name="intermediator_involved"
                control={form.control}
              />
              <TriStateField
                label="Info Belongs to Customer"
                name="info_belong_customer"
                control={form.control}
              />
              <TriStateField
                label="Customer Commits to Loan"
                name="customer_commit_loan"
                control={form.control}
              />
            </CardContent>
          </Card>

          {/* ── 5. Emergency Contacts ────────────────────────────── */}
          <Card>
            <CardHeader>
              <CardTitle>Emergency Contacts</CardTitle>
              <CardDescription>
                Record results from contacting emergency contacts (EC1 &amp;
                EC2)
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-4">
                <SectionTitle>Emergency Contact 1</SectionTitle>
                <TriStateField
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
                          placeholder="Describe the outcome of contacting EC1…"
                          rows={3}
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
                <TriStateField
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
                          placeholder="Describe the outcome of contacting EC2…"
                          rows={3}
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

          {/* ── 6. Statements ────────────────────────────────────── */}
          <Card>
            <CardHeader>
              <CardTitle>Statements &amp; Description</CardTitle>
              <CardDescription>
                Record verbal statements from all parties and summarise the
                investigation
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="customer_statement"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Customer Statement</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Customer's own words or summary of their statement…"
                          rows={4}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="sc_statement"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>SC Statement</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Sales Coordinator's statement…"
                          rows={4}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="promotor_statement"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Promotor Statement</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Promotor's statement…"
                          rows={4}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="other_statement"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Other Statement</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Any other relevant statement…"
                          rows={4}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="report_description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Report Description</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Provide a comprehensive narrative of the investigation findings…"
                        rows={6}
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
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          {/* ── 7. Results & Conclusion ──────────────────────────── */}
          <Card>
            <CardHeader>
              <CardTitle>Results &amp; Conclusion</CardTitle>
              <CardDescription>
                Select the visit outcome and overall investigation result
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-6 sm:grid-cols-2">
              {/* Home visit result */}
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

              {/* Overall result */}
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

              {/* Remark */}
              <FormField
                control={form.control}
                name="remark"
                render={({ field }) => (
                  <FormItem className="sm:col-span-2">
                    <FormLabel>Remark / Additional Notes</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Any additional notes or remarks for the reviewer…"
                        rows={3}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          {/* ── Submit bar ───────────────────────────────────────── */}
          <div className="flex items-center justify-end gap-3 pb-8">
            <Link href="/dashboard/investigation-reports">
              <Button type="button" variant="outline" disabled={isPending}>
                Cancel
              </Button>
            </Link>
            <Button
              type="submit"
              disabled={isPending}
              className="gap-2 min-w-36"
            >
              {isPending ? (
                <>
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  Saving…
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  Save as Draft
                </>
              )}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
