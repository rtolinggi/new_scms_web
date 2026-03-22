'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { CheckCircle2, ChevronLeft, ExternalLink, FileText, History, MinusCircle, Send, User, XCircle } from 'lucide-react';
import { toast } from 'sonner';

import { cn, formatDateSafe } from '@/lib/utils';
import { leadReviewService, type CaseTimelineItem, type SubmitLeadReviewRequest, type VisitTimelineItem } from '@/services/lead-review-service';
import { masterDataService } from '@/services/master-data-service';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';

type Primitive = string | number | boolean | null | undefined;

const reviewSchema = z.object({
  review_result: z.enum(['APPROVED', 'RETURNED_TO_INVESTIGATOR']),
  fraud: z.boolean(),
  sc_violation: z.boolean(),
  pos_violation: z.boolean(),
  case_result: z.string(),
  case_result_detail: z.string().optional(),
  case_summary: z.string(),
  recommend_action_sc: z.string(),
  recommend_action_pos: z.string(),
  recommend_special_investigation: z.boolean(),
  recommend_collection_action: z.string(),
  evidence_check: z.string(),
  remark: z.string(),
}).superRefine((val, ctx) => {
  if (!val.case_summary || val.case_summary.trim() === '') {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['case_summary'], message: 'Case summary is required' });
  }

  if (!val.remark || val.remark.trim().length < 5) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['remark'], message: 'Remark minimum 5 characters' });
  }

  if (val.review_result === 'RETURNED_TO_INVESTIGATOR') {
    return;
  }

  if (!val.case_result || val.case_result.trim() === '') {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['case_result'], message: 'Case result is required' });
  }

  if (val.case_result === 'OTHER' && (!val.case_result_detail || val.case_result_detail.trim() === '')) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['case_result_detail'], message: 'Detail is required when case result is OTHER' });
  }

  if (!val.recommend_action_sc || val.recommend_action_sc.trim() === '') {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['recommend_action_sc'], message: 'Recommendation SC is required' });
  }

  if (!val.recommend_action_pos || val.recommend_action_pos.trim() === '') {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['recommend_action_pos'], message: 'Recommendation POS is required' });
  }

  if (!val.recommend_collection_action || val.recommend_collection_action.trim() === '') {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['recommend_collection_action'], message: 'Collection recommendation is required' });
  }

  if (!val.evidence_check || val.evidence_check.trim() === '') {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['evidence_check'], message: 'Evidence check is required' });
  }
});

type ReviewFormValues = z.infer<typeof reviewSchema>;

const CASE_REPORT_HIDDEN_KEYS = new Set(['id', 'investigator_id', 'case_id', 'overall_result_id', 'home_visit_result_id']);

const CASE_REPORT_GROUPS: Array<{ title: string; keys: string[] }> = [
  { title: 'Customer Visit Findings', keys: ['customer_contactable', 'customer_present', 'customer_address_valid', 'customer_working', 'customer_work_address_valid'] },
  { title: 'Product Verification', keys: ['get_new_product', 'customer_show_product', 'product_same'] },
  { title: 'Financial Findings', keys: ['dp_paid', 'pay_extra'] },
  { title: 'Intermediary & Ownership', keys: ['intermediator_involved', 'info_belong_customer', 'customer_commit_loan'] },
  { title: 'Emergency Contacts', keys: ['ec1_contactable', 'ec1_result', 'ec2_contactable', 'ec2_result'] },
  { title: 'Statements', keys: ['customer_statement', 'sc_statement', 'promotor_statement', 'other_statement', 'report_description', 'remark'] },
  { title: 'Result Summary', keys: ['home_visit_result_name', 'overall_result_name', 'status', 'submitted_at', 'updated_at', 'created_at', 'evidence_url'] },
];

function parseApiError(error: unknown): string {
  if (typeof error === 'object' && error !== null) {
    const maybeResponse = (error as { response?: { data?: { message?: string } } }).response;
    return maybeResponse?.data?.message ?? 'Failed to submit review';
  }
  return 'Failed to submit review';
}

function humanizeKey(key: string): string {
  return key
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (m) => m.toUpperCase())
    .replace('Ec1', 'EC1')
    .replace('Ec2', 'EC2')
    .replace('Url', 'URL');
}

function normalizeTimelineEvent(eventType: string): string {
  const lower = eventType.toLowerCase();
  if (lower === 'investigation_started') return 'INVESTIGATION_REPORT_STARTED';
  if (lower === 'investigation_submited' || lower === 'INVESTIGATION_REPORT_SUBMITTED') return 'INVESTIGATION_REPORT_SUBMITTED';
  return eventType;
}

function isUrl(value: string): boolean {
  try {
    const u = new URL(value);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

function BoolIcon({ value }: { value: boolean | null | undefined }) {
  if (value === true) return <CheckCircle2 className="h-4 w-4 text-emerald-600" />;
  if (value === false) return <XCircle className="h-4 w-4 text-rose-600" />;
  return <MinusCircle className="h-4 w-4 text-muted-foreground" />;
}

function CaseInfoGroup({ title, rows }: { title: string; rows: Array<[string, Primitive]> }) {
  return (
    <div className="rounded-2xl border border-border/60 bg-linear-to-b from-background to-muted/20 p-5">
      <h4 className="mb-4 text-sm font-semibold uppercase tracking-wide text-primary">{title}</h4>
      <div className="grid gap-3 md:grid-cols-2">
        {rows.map(([k, v]) => (
          <div key={k} className="rounded-xl border border-border/50 bg-background/80 p-3">
            <p className="text-xs text-muted-foreground">{k}</p>
            <p className="text-sm font-medium wrap-break-word">{String(v ?? '-')}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function CaseTimelineVertical({ events }: { events: CaseTimelineItem[] }) {
  if (!events.length) {
    return <div className="rounded-xl border border-border/60 bg-muted/20 p-4 text-sm text-muted-foreground">No timeline event found.</div>;
  }

  return (
    <div className="space-y-0">
      {events.map((event, idx) => (
        <div key={event.id} className="relative flex gap-4 pb-6 pl-1">
          {idx < events.length - 1 && <div className="absolute left-3.75 top-7 h-[calc(100%-8px)] w-0.5 bg-border" />}
          <div className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-primary bg-primary/10">
            <History className="h-3.5 w-3.5 text-primary" />
          </div>
          <div className="min-w-0 flex-1 rounded-xl border border-border/50 bg-background p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold">{normalizeTimelineEvent(event.event_type)}</p>
              <p className="text-xs text-muted-foreground">{formatDateSafe(event.created_at, 'PPP HH:mm')}</p>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">{event.description || '-'}</p>
            <p className="mt-2 text-xs text-muted-foreground">Actor: {event.actor_name || '-'}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

function CaseReportGroup({
  title,
  entries,
}: {
  title: string;
  entries: Array<[string, Primitive]>;
}) {
  if (!entries.length) return null;

  return (
    <div className="rounded-2xl border border-border/60 bg-linear-to-b from-background to-muted/20 p-5">
      <h4 className="mb-4 text-sm font-semibold uppercase tracking-wide text-primary">{title}</h4>
      <div className="grid gap-3 md:grid-cols-2">
        {entries.map(([key, value]) => {
          const isBool = typeof value === 'boolean' || value === null;
          const isEvidenceLink = key === 'evidence_url' && typeof value === 'string' && value && isUrl(value);

          return (
            <div key={key} className="rounded-xl border border-border/50 bg-background/80 p-3">
              <p className="text-xs text-muted-foreground">{humanizeKey(key)}</p>
              {isBool ? (
                <div className="mt-1 flex items-center gap-2 text-sm font-medium">
                  <BoolIcon value={value as boolean | null} />
                  <span>{value === true ? 'Yes' : value === false ? 'No' : 'N/A'}</span>
                </div>
              ) : isEvidenceLink ? (
                <a href={value as string} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
                  Open Evidence
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              ) : (
                <p className="mt-1 text-sm font-medium wrap-break-word">{String(value ?? '-')}</p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function LeadReviewDetailPage() {
  const params = useParams<{ caseId: string }>();
  const caseId = Array.isArray(params.caseId) ? params.caseId[0] : params.caseId;
  const router = useRouter();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('report');
  const [reportSubTab, setReportSubTab] = useState('case-information');

  const { data: detail, isLoading, isError, error } = useQuery({
    queryKey: ['lead-review-detail', caseId],
    queryFn: () => leadReviewService.getDetail(caseId),
    enabled: Boolean(caseId),
  });

  const { data: actionSC } = useQuery({ queryKey: ['master-data', 'recommend-action-sc'], queryFn: () => masterDataService.listRecommendActionSC() });
  const { data: actionPOS } = useQuery({ queryKey: ['master-data', 'recommend-action-pos'], queryFn: () => masterDataService.listRecommendActionPOS() });
  const { data: collectionActions } = useQuery({ queryKey: ['master-data', 'recommend-collection-actions'], queryFn: () => masterDataService.listRecommendCollectionActions() });
  const { data: evidenceChecks } = useQuery({ queryKey: ['master-data', 'evidence-checks'], queryFn: () => masterDataService.listEvidenceChecks() });
  const { data: caseResults } = useQuery({ queryKey: ['master-data', 'case-results'], queryFn: () => masterDataService.listCaseResults() });

  const { register, control, handleSubmit, watch, formState: { errors } } = useForm<ReviewFormValues>({
    resolver: zodResolver(reviewSchema),
    defaultValues: {
      review_result: 'APPROVED',
      fraud: false,
      sc_violation: false,
      pos_violation: false,
      recommend_special_investigation: false,
      case_result: '',
      case_result_detail: '',
      case_summary: '',
      recommend_action_sc: '',
      recommend_action_pos: '',
      recommend_collection_action: '',
      evidence_check: '',
      remark: '',
    },
  });

  const mutation = useMutation({
    mutationFn: (values: ReviewFormValues) => {
      const payload: SubmitLeadReviewRequest = { ...values, case_id: caseId };
      return leadReviewService.submitReview(payload);
    },
    onSuccess: () => {
      toast.success('Review submitted successfully');
      queryClient.invalidateQueries({ queryKey: ['lead-review-queue'] });
      queryClient.invalidateQueries({ queryKey: ['lead-review-detail', caseId] });
      router.push('/dashboard/lead-reviews');
    },
    onError: (submitError) => toast.error(parseApiError(submitError)),
  });

  const reviewResult = watch('review_result');
  const selectedCaseResult = watch('case_result');

  const caseInformation = detail?.data?.case_information ?? null;
  const caseReport = detail?.data?.case_report ?? null;
  const investigator = detail?.data?.investigator ?? null;
  const visitTimeline: VisitTimelineItem[] = detail?.data?.visit_timeline ?? [];
  const caseTimeline = detail?.data?.case_timeline ?? [];

  const infoGroups = useMemo(() => {
    const d = caseInformation || {};
    return {
      basic: [
        ['Case Number', d.case_number as Primitive], ['Case Source', d.case_source as Primitive], ['Case Type', d.case_type as Primitive],
        ['Case Label', d.case_label as Primitive], ['Case Level', d.case_level as Primitive], ['Area', d.area as Primitive],
      ] as Array<[string, Primitive]>,
      customer: [
        ['User ID', d.user_id as Primitive], ['Listing ID', d.listing_id as Primitive], ['Mobile', d.mobile as Primitive], ['Province', d.province as Primitive], ['City', d.city as Primitive], ['District', d.district as Primitive],
      ] as Array<[string, Primitive]>,
      address: [['KTP Address', d.ktp_address as Primitive], ['Home Address', d.home_address as Primitive], ['Work Address', d.work_address as Primitive]] as Array<[string, Primitive]>,
      metadata: [['Creator', d.case_creator as Primitive], ['Creator Dept', d.creator_dept as Primitive], ['Create Date', d.create_date as Primitive], ['Create Week', d.create_week as Primitive]] as Array<[string, Primitive]>,
      objective: [['Case Description', d.case_description as Primitive], ['Case Objective', d.case_objective as Primitive]] as Array<[string, Primitive]>,
    };
  }, [caseInformation]);

  const caseReportGroups = useMemo(() => {
    if (!caseReport) return [] as Array<{ title: string; entries: Array<[string, Primitive]> }>;

    const source = Object.entries(caseReport).filter(([k]) => !CASE_REPORT_HIDDEN_KEYS.has(k));
    const byKey = new Map(source as Array<[string, Primitive]>);

    const grouped = CASE_REPORT_GROUPS.map((group) => {
      const entries = group.keys
        .filter((k) => byKey.has(k))
        .map((k) => [k, byKey.get(k)] as [string, Primitive]);
      return { title: group.title, entries };
    }).filter((g) => g.entries.length > 0);

    const usedKeys = new Set(grouped.flatMap((g) => g.entries.map(([k]) => k)));
    const others = source.filter(([k]) => !usedKeys.has(k)) as Array<[string, Primitive]>;
    if (others.length) grouped.push({ title: 'Additional Information', entries: others });

    return grouped;
  }, [caseReport]);

  if (isLoading) {
    return <div className="p-8"><Skeleton className="h-150 w-full rounded-3xl" /></div>;
  }

  if (isError) {
    return <div className="rounded-xl border border-destructive/40 bg-destructive/5 p-6 text-sm text-destructive">Failed to load review detail: {error instanceof Error ? error.message : 'Unknown error'}</div>;
  }

  return (
    <div className="mx-auto max-w-7xl animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="mb-6 flex items-center justify-between gap-3">
        <Button variant="ghost" className="gap-2 rounded-full" asChild>
          <Link href="/dashboard/lead-reviews"><ChevronLeft className="h-4 w-4" />Back to Queue</Link>
        </Button>
        <Badge className="h-8 bg-amber-100 px-4 py-0 text-amber-700 hover:bg-amber-100">ON LEAD REVIEW</Badge>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="mb-6 grid h-auto w-full grid-cols-3 gap-2 bg-transparent p-0">
              <TabsTrigger value="report" className="h-12 rounded-xl border border-border/60 bg-background/50"><FileText className="mr-2 h-4 w-4" />Investigation Report</TabsTrigger>
              <TabsTrigger value="investigator" className="h-12 rounded-xl border border-border/60 bg-background/50"><User className="mr-2 h-4 w-4" />Investigator</TabsTrigger>
              <TabsTrigger value="timeline" className="h-12 rounded-xl border border-border/60 bg-background/50"><History className="mr-2 h-4 w-4" />Case Timeline</TabsTrigger>
            </TabsList>

            <TabsContent value="report" className="mt-0">
              <Card className="rounded-3xl border-border/60 shadow-lg">
                <CardHeader className="border-b bg-muted/20">
                  <CardTitle className="text-xl">Investigation Report</CardTitle>
                  <CardDescription>Informasi dari BI task dan report investigator.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6 p-6">
                  <Tabs value={reportSubTab} onValueChange={setReportSubTab}>
                    <TabsList className="grid w-full grid-cols-2">
                      <TabsTrigger value="case-information">Case Information</TabsTrigger>
                      <TabsTrigger value="case-report">Case Report</TabsTrigger>
                    </TabsList>
                    <TabsContent value="case-information" className="mt-4 space-y-5">
                      <CaseInfoGroup title="Basic Case" rows={infoGroups.basic} />
                      <CaseInfoGroup title="Customer" rows={infoGroups.customer} />
                      <CaseInfoGroup title="Address" rows={infoGroups.address} />
                      <CaseInfoGroup title="Metadata" rows={infoGroups.metadata} />
                      <CaseInfoGroup title="Objective" rows={infoGroups.objective} />
                    </TabsContent>
                    <TabsContent value="case-report" className="mt-4 space-y-5">
                      {caseReportGroups.map((group) => (
                        <CaseReportGroup key={group.title} title={group.title} entries={group.entries} />
                      ))}
                    </TabsContent>
                  </Tabs>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="investigator" className="mt-0">
              <Card className="rounded-3xl border-border/60 p-6 shadow-lg">
                <h3 className="text-2xl font-semibold">{investigator?.name || 'Unknown Investigator'}</h3>
                <p className="text-muted-foreground">{investigator?.email || '-'}</p>
                <div className="mt-6 space-y-4">
                  <h4 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Investigator Visit Timeline</h4>
                  {!visitTimeline.length ? (
                    <div className="rounded-xl border border-border/60 bg-muted/20 p-4 text-sm text-muted-foreground">No visit plan timeline for this case.</div>
                  ) : (
                    visitTimeline.map((visit) => (
                      <div key={visit.id} className="rounded-2xl border border-border/40 p-4">
                        <div className="flex items-center justify-between">
                          <p className="text-sm font-semibold">{visit.visit_type || 'ETC'}</p>
                          <Badge variant="outline">{visit.status || 'UNKNOWN'}</Badge>
                        </div>
                        <div className="mt-3 space-y-2">
                          {(visit.milestones || []).map((m, idx) => (
                            <div key={`${visit.id}-${m.step}-${idx}`} className="flex items-start gap-3">
                              <div className="mt-1 h-2.5 w-2.5 rounded-full bg-primary" />
                              <div>
                                <p className="text-sm font-medium">{m.label}</p>
                                <p className="text-xs text-muted-foreground">{formatDateSafe(m.time || null, 'PPP HH:mm')}</p>
                              </div>
                            </div>
                          ))}
                          <p className="text-xs text-muted-foreground">Address: {visit.address || '-'}</p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </Card>
            </TabsContent>

            <TabsContent value="timeline" className="mt-0">
              <Card className="rounded-3xl border-border/60 shadow-lg">
                <CardHeader>
                  <CardTitle>Case Timeline</CardTitle>
                  <CardDescription>Flow detail dari tabel case_timeline.</CardDescription>
                </CardHeader>
                <CardContent>
                  <CaseTimelineVertical events={caseTimeline} />
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>

        <div className="lg:col-span-4">
          <form onSubmit={handleSubmit((values) => mutation.mutate(values))} className="space-y-6">
            <Card className="sticky top-6 rounded-3xl border-2 border-primary/20 bg-background/95 shadow-2xl backdrop-blur-md">
              <CardHeader className="bg-primary/5 pb-5 pt-7">
                <CardTitle className="text-lg">Review Decision</CardTitle>
                <CardDescription>Putusan Lead Security untuk case ini</CardDescription>
              </CardHeader>
              <CardContent className="space-y-5 pt-6">
                <div className="space-y-2">
                  <Label className="text-sm font-semibold">Action Result</Label>
                  <Controller name="review_result" control={control} render={({ field }) => (
                    <Select onValueChange={field.onChange} value={field.value}>
                      <SelectTrigger className="h-12 rounded-xl"><SelectValue placeholder="Select verdict" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="APPROVED">Approve to Anti Fraud</SelectItem>
                        <SelectItem value="RETURNED_TO_INVESTIGATOR">Return to Investigator</SelectItem>
                      </SelectContent>
                    </Select>
                  )} />
                </div>

                <div className="rounded-xl border border-border/50 bg-muted/20 p-3 text-xs text-muted-foreground">
                  Default indicator: `Fraud`, `SC Violation`, `POS Violation`, dan `Recommend Special Investigation` disimpan sebagai `false`.
                </div>

                {reviewResult === 'RETURNED_TO_INVESTIGATOR' && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                    Return mode aktif. Hanya <strong>Case Summary</strong> dan <strong>Reviewer Note</strong> yang wajib diisi.
                  </div>
                )}

                {reviewResult === 'APPROVED' && (
                  <>
                    <div className="space-y-2">
                      <Label className="text-sm font-semibold">Case Result</Label>
                      <Controller name="case_result" control={control} render={({ field }) => (
                        <Select onValueChange={field.onChange} value={field.value}>
                          <SelectTrigger><SelectValue placeholder="Select case result" /></SelectTrigger>
                          <SelectContent>
                            {(caseResults?.data || []).map((item) => <SelectItem key={item.id} value={item.code}>{item.name}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      )} />
                      {errors.case_result && <p className="text-xs text-destructive">{errors.case_result.message}</p>}
                    </div>

                    {selectedCaseResult === 'OTHER' && (
                      <div className="space-y-2">
                        <Label className="text-sm font-semibold">Case Result Detail</Label>
                        <Textarea className="min-h-22.5 rounded-xl resize-none" {...register('case_result_detail')} />
                        {errors.case_result_detail && <p className="text-xs text-destructive">{errors.case_result_detail.message}</p>}
                      </div>
                    )}

                    {[['recommend_action_sc', 'Recommendation Action to SC', actionSC?.data || []], ['recommend_action_pos', 'Recommendation Action to POS', actionPOS?.data || []], ['recommend_collection_action', 'Recommend Action to Collection', collectionActions?.data || []], ['evidence_check', 'Evidence Check', evidenceChecks?.data || []]]
                      .map(([name, label, list]) => (
                        <div key={name as string} className="space-y-2">
                          <Label className="text-sm font-semibold">{label as string}</Label>
                          <Controller
                            name={name as 'recommend_action_sc' | 'recommend_action_pos' | 'recommend_collection_action' | 'evidence_check'}
                            control={control}
                            render={({ field }) => (
                              <Select onValueChange={field.onChange} value={field.value}>
                                <SelectTrigger><SelectValue placeholder={`Select ${String(label).toLowerCase()}`} /></SelectTrigger>
                                <SelectContent>
                                  {(list as Array<{ id: string; code: string; name: string }>).map((item) => <SelectItem key={item.id} value={item.code}>{item.name}</SelectItem>)}
                                </SelectContent>
                              </Select>
                            )}
                          />
                        </div>
                      ))}
                  </>
                )}

                <div className="space-y-2">
                  <Label className="text-sm font-semibold">Case Summary</Label>
                  <Textarea className="min-h-22.5 rounded-xl resize-none" {...register('case_summary')} />
                  {errors.case_summary && <p className="text-xs text-destructive">{errors.case_summary.message}</p>}
                </div>

                <div className="space-y-2">
                  <Label className="text-sm font-semibold">Reviewer Note</Label>
                  <Textarea className="min-h-27.5 rounded-xl resize-none" {...register('remark')} />
                  {errors.remark && <p className="text-xs text-destructive">{errors.remark.message}</p>}
                </div>
              </CardContent>

              <CardFooter className="px-6 pb-7">
                <Button type="submit" className="h-12 w-full rounded-xl font-semibold" disabled={mutation.isPending}>
                  {mutation.isPending ? 'Submitting...' : <><span>{reviewResult === 'APPROVED' ? 'Commit to Anti Fraud' : 'Send Back to Investigator'}</span><Send className="ml-2 h-4 w-4" /></>}
                </Button>
              </CardFooter>
            </Card>
          </form>
        </div>
      </div>
    </div>
  );
}
