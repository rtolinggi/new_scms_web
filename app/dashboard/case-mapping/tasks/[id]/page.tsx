"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, UserCircle, Clock, FileText, PlusCircle, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

import { caseMappingService } from "@/services/case-mapping-service";
import { addSelectedTaskId, getSelectedTaskIds, removeSelectedTaskId } from "@/lib/case-mapping-selection";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function TaskDetailPage() {
  const params = useParams();
  const taskId = params.id as string;
  const [isSelected, setIsSelected] = useState(false);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["available-task-detail", taskId],
    queryFn: () => caseMappingService.getAvailableTaskDetail(taskId),
    enabled: !!taskId,
  });

  useEffect(() => {
    setIsSelected(getSelectedTaskIds().includes(taskId));
  }, [taskId]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (isError || !data?.data) {
    return (
      <div className="p-6 text-center text-destructive bg-destructive/10 rounded-md border border-destructive/20 m-6">
        Failed to load task details.
      </div>
    );
  }

  const task = data.data;

  const requirements = [
    { label: "Need Statement Letter", value: toYesNo(task.need_statement_letter) },
    { label: "Need Work Place Check", value: toYesNo(task.need_work_place_check) },
    { label: "Need Home Address Check", value: toYesNo(task.need_home_address_check) },
    { label: "Need POS Check", value: toYesNo(task.need_pos_check) },
    { label: "Need KTP Dukcapil Check", value: toYesNo(task.need_ktp_dukcapil_check) },
    { label: "If Sales Violation", value: toYesNo(task.if_sales_violation) },
    { label: "If POS Violation", value: toYesNo(task.if_pos_violation) },
  ];

  const handleToggleSelected = () => {
    if (isSelected) {
      removeSelectedTaskId(task.id);
      setIsSelected(false);
      toast.success("Task removed from selected list");
      return;
    }

    addSelectedTaskId(task.id);
    setIsSelected(true);
    toast.success("Task added to selected list");
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center space-x-4">
          <Link href="/dashboard/case-mapping">
            <Button variant="outline" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Task Details</h2>
            <p className="text-muted-foreground mt-1">
              Grouped detail view to speed up review and mapping decision.
            </p>
          </div>
        </div>

        <Button onClick={handleToggleSelected} className="gap-2">
          {isSelected ? <CheckCircle2 className="h-4 w-4" /> : <PlusCircle className="h-4 w-4" />}
          {isSelected ? "Added to Selected" : "Add to Selected"}
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="md:col-span-1 border-t-4 border-t-primary shadow-md h-fit">
          <CardHeader className="text-center pb-2">
            <div className="w-20 h-20 mx-auto bg-primary/10 rounded-full flex items-center justify-center mb-4">
              <FileText className="h-10 w-10 text-primary" />
            </div>
            <CardTitle className="text-lg">{task.pro_name || "-"}</CardTitle>
            <CardDescription>{task.listing_id || "No listing id"}</CardDescription>
            <div className="mt-4 flex flex-wrap gap-2 justify-center">
              <Badge className="bg-green-600 text-white">{(task as any).status || "Available"}</Badge>
              {isSelected && <Badge variant="secondary">Selected</Badge>}
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <InfoRow label="Lead Security" value={task.lead_security_name || "-"} icon={<UserCircle className="w-4 h-4" />} />
            <InfoRow label="Import Date" value={formatDateTime(task.import_date)} icon={<Clock className="w-4 h-4" />} />
            <InfoRow label="Import Batch" value={task.import_batch} />
          </CardContent>
        </Card>

        <div className="md:col-span-2 space-y-6">
          <GroupCard
            title="Location Group"
            description="Area and location scope used for geographic mapping."
            fields={[
              { label: "Area", value: task.area },
              { label: "Province", value: task.province },
              { label: "City", value: task.city },
              { label: "District", value: task.district },
            ]}
          />

          <GroupCard
            title="User Profile Group"
            description="Core profile and address identity for investigation context."
            fields={[
              { label: "User ID", value: task.user_id },
              { label: "Listing ID", value: task.listing_id },
              { label: "Mobile", value: task.mobile },
              { label: "KTP Address", value: task.ktp_address },
              { label: "Home Address", value: task.home_address },
              { label: "Work Address", value: task.work_address },
            ]}
          />

          <GroupCard
            title="Requirement Group"
            description="Investigation requirements and violation indicators."
            fields={requirements}
          />

          <GroupCard
            title="Case Group"
            description="Case metadata, labeling, and objective information."
            fields={[
              { label: "Case Type", value: task.case_type },
              { label: "Case Label", value: task.case_label },
              { label: "Case Level", value: task.case_level },
              { label: "Case Source", value: task.case_source },
              { label: "Case Number", value: task.case_number || "-" },
              { label: "Case Creator", value: task.case_creator },
              { label: "Creator Dept", value: task.creator_dept },
              { label: "Create Date", value: formatDate(task.create_date) },
              { label: "Create Week", value: formatDate(task.create_week) },
              { label: "Case Description", value: task.case_description },
              { label: "Case Objective", value: task.case_objective },
            ]}
          />

          <GroupCard
            title="Reference IDs Group"
            description="Additional BI identifiers and status markers."
            fields={[
              { label: "Shop ID Limit", value: task.shopidlimit },
              { label: "Sales ID Limit", value: task.salesidlimit },
              { label: "Shop ID List", value: task.shopidlist },
              { label: "Sales ID List", value: task.salesidlist },
              { label: "Shop Status", value: task.shop_status },
              { label: "Sales Status", value: task.sales_status },
            ]}
          />
        </div>
      </div>
    </div>
  );
}

function GroupCard({
  title,
  description,
  fields,
}: {
  title: string;
  description: string;
  fields: Array<{ label: string; value?: string | null }>;
}) {
  return (
    <Card className="shadow-sm">
      <CardHeader>
        <CardTitle className="text-lg">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {fields.map((field) => (
            <div key={`${title}-${field.label}`} className="bg-muted/50 p-3 rounded-lg border border-border/50">
              <div className="text-sm text-muted-foreground mb-1">{field.label}</div>
              <div className="font-medium text-foreground wrap-break-word">{field.value || "-"}</div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function InfoRow({ label, value, icon }: { label: string; value?: string | null; icon?: ReactNode }) {
  return (
    <div className="flex items-start gap-2 rounded-md border p-3 bg-muted/30">
      {icon && <span className="text-muted-foreground mt-0.5">{icon}</span>}
      <div>
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-sm font-medium wrap-break-word">{value || "-"}</p>
      </div>
    </div>
  );
}

function toYesNo(value?: boolean | null) {
  return value ? "Yes" : "No";
}

function formatDate(value?: string | null) {
  if (!value) return "-";
  return new Date(value).toLocaleDateString();
}

function formatDateTime(value?: string | null) {
  if (!value) return "-";
  return new Date(value).toLocaleString();
}
