"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ColumnDef, PaginationState, VisibilityState } from "@tanstack/react-table";
import { toast } from "sonner";
import { Filter, CheckSquare, AlertCircle, Eye } from "lucide-react";

import { caseMappingService } from "@/services/case-mapping-service";
import type { AvailableTask } from "@/types/case-mapping";

import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { DataTable } from "@/components/tables/data-table";
import {
  clearSelectedTaskIds,
  getSelectedTaskIds,
  setSelectedTaskIds,
} from "@/lib/case-mapping-selection";

const EMPTY_TASKS: AvailableTask[] = [];

interface TaskFilters {
  page?: number;
  limit?: number;
  area?: string;
  case_type?: string;
  case_level?: string;
}

const DEFAULT_COLUMN_VISIBILITY: VisibilityState = {
  area: false,
  pro_name: false,
  case_creator: false,
  creator_dept: false,
  create_week: false,
  create_date: false,
  case_source: false,
  province: false,
  city: false,
  case_label: false,
  case_number: false,
  case_description: false,
  case_objective: false,
  if_sales_violation: false,
  if_pos_violation: false,
  need_statement_letter: false,
  need_work_place_check: false,
  need_home_address_check: false,
  need_pos_check: false,
  need_ktp_dukcapil_check: false,
  ktp_address: false,
  work_address: false,
  mobile: false,
  shopidlimit: false,
  salesidlimit: false,
  shopidlist: false,
  salesidlist: false,
  shop_status: false,
  sales_status: false,
  import_batch: false,
  import_date: false,
  lead_security_name: false,
};

export default function CaseMappingPage() {
  const queryClient = useQueryClient();
  const [filters, setFilters] = useState<TaskFilters>({
    page: 1,
    limit: 10,
  });
  const [selectedTasks, setSelectedTasks] = useState<string[]>(() => getSelectedTaskIds());
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["available-tasks", filters],
    queryFn: () => caseMappingService.getAvailableTasks(filters),
    retry: 1,
    retryDelay: 1000,
  });

  const { data: filterOptionsData } = useQuery({
    queryKey: ["available-task-filter-options"],
    queryFn: () => caseMappingService.getAvailableTaskFilterOptions(),
    staleTime: 60 * 1000,
  });

  const createMappingMutation = useMutation({
    mutationFn: async (taskIds: string[]) => {
      return await caseMappingService.createMapping({ task_ids: taskIds });
    },
    onSuccess: (response) => {
      if (response.success) {
        clearSelectedTaskIds();
        toast.success(
          `Mapping submitted successfully. ${selectedTasks.length} tasks submitted for approval.`,
        );
        setSelectedTasks([]);
        queryClient.invalidateQueries({ queryKey: ["available-tasks"] });
        queryClient.invalidateQueries({ queryKey: ["available-task-filter-options"] });
        refetch();
      } else {
        toast.error(response.message || "Failed to submit mapping");
      }
      setIsSubmitting(false);
    },
    onError: (err: unknown) => {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Failed to submit mapping";
      toast.error(message);
      setIsSubmitting(false);
    },
  });

  const tasks = data?.data ?? EMPTY_TASKS;
  const pagination = data?.pagination;
  const filterOptions = filterOptionsData?.data;
  const areas = filterOptions?.areas ?? [];
  const caseTypes = filterOptions?.case_types ?? [];
  const caseLevels = filterOptions?.case_levels ?? [];

  useEffect(() => {
    setSelectedTaskIds(selectedTasks);
  }, [selectedTasks]);

  const handleSelectTask = (taskId: string) => {
    setSelectedTasks((prev) =>
      prev.includes(taskId)
        ? prev.filter((id) => id !== taskId)
        : [...prev, taskId],
    );
  };

  const handleSelectAll = () => {
    const availableTaskIds = tasks.map((task) => task.id);

    if (selectedTasks.length === availableTaskIds.length) {
      setSelectedTasks([]);
    } else {
      setSelectedTasks(availableTaskIds);
    }
  };

  const handleSubmitMapping = () => {
    if (selectedTasks.length === 0) {
      toast.error("Please select at least one task");
      return;
    }
    setIsSubmitting(true);
    createMappingMutation.mutate(selectedTasks);
  };

  const handleClearSelected = () => {
    setSelectedTasks([]);
    clearSelectedTaskIds();
    toast.success("Selected tasks cleared");
  };

  const handlePaginationChange = (
    updater: PaginationState | ((prev: PaginationState) => PaginationState),
  ) => {
    const next =
      typeof updater === "function"
        ? updater({
            pageIndex: (filters.page ?? 1) - 1,
            pageSize: filters.limit ?? 10,
          })
        : updater;
    setFilters((prev) => ({
      ...prev,
      page: next.pageIndex + 1,
      limit: next.pageSize,
    }));
  };

  const handleFilterChange = (key: keyof TaskFilters, value: string) => {
    setFilters((prev) => ({
      ...prev,
      [key]: value === "all" ? undefined : value,
      page: 1,
    }));
  };


  const columns: ColumnDef<AvailableTask>[] = [
    {
      id: "select",
      header: () => (
        <Checkbox
          checked={selectedTasks.length > 0 && selectedTasks.length === tasks.length}
          onCheckedChange={handleSelectAll}
          disabled={tasks.length === 0}
        />
      ),
      enableHiding: false,
      cell: ({ row }) => (
        <Checkbox
          checked={selectedTasks.includes(row.original.id)}
          onCheckedChange={() => handleSelectTask(row.original.id)}
        />
      ),
      size: 50,
    },
    { accessorKey: "user_id", header: "User ID", enableHiding: false, size: 100 },
    { accessorKey: "listing_id", header: "Listing ID", enableHiding: false, size: 120 },
    { accessorKey: "district", header: "District", enableHiding: false, size: 120 },
    { accessorKey: "case_type", header: "Case Type", enableHiding: false, size: 140 },
    {
      accessorKey: "case_level",
      header: "Case Level",
      enableHiding: false,
      size: 100,
      cell: ({ row }) => <CaseLevelBadge level={row.original.case_level} />,
    },
    {
      accessorKey: "home_address",
      header: "Home Address",
      enableHiding: false,
      size: 200,
      cell: ({ row }) => (
        <div className="max-w-45 truncate" title={row.original.home_address || "-"}>
          {row.original.home_address || "-"}
        </div>
      ),
    },
    {
      accessorKey: "status",
      header: "Status",
      enableHiding: false,
      size: 100,
      cell: () => (
        <Badge variant="default" className="text-xs bg-green-600">
          Available
        </Badge>
      ),
    },
    {
      id: "actions",
      header: "Action",
      enableSorting: false,
      enableHiding: false,
      size: 120,
      cell: ({ row }) => (
        <Link href={`/dashboard/case-mapping/tasks/${row.original.id}`}>
          <Button variant="outline" size="sm">
            <Eye className="h-4 w-4 mr-1" />
            View Detail
          </Button>
        </Link>
      ),
    },
    { accessorKey: "area", header: "Area", size: 100 },
    { accessorKey: "pro_name", header: "Pro Name", size: 100 },
    { accessorKey: "case_creator", header: "Case Creator", size: 120 },
    { accessorKey: "creator_dept", header: "Creator Dept", size: 120 },
    { accessorKey: "create_week", header: "Create Week", size: 100 },
    { accessorKey: "create_date", header: "Create Date", size: 120 },
    { accessorKey: "case_source", header: "Case Source", size: 120 },
    { accessorKey: "province", header: "Province", size: 120 },
    { accessorKey: "city", header: "City", size: 120 },
    { accessorKey: "shopidlimit", header: "Shop ID Limit", size: 100 },
    { accessorKey: "salesidlimit", header: "Sales ID Limit", size: 100 },
    { accessorKey: "shopidlist", header: "Shop ID List", size: 150 },
    { accessorKey: "salesidlist", header: "Sales ID List", size: 150 },
    { accessorKey: "shop_status", header: "Shop Status", size: 100 },
    { accessorKey: "sales_status", header: "Sales Status", size: 100 },
    { accessorKey: "case_label", header: "Case Label", size: 120 },
    { accessorKey: "case_number", header: "Case Number", size: 120 },
    { accessorKey: "case_description", header: "Case Description", size: 200 },
    { accessorKey: "case_objective", header: "Case Objective", size: 200 },
    {
      accessorKey: "if_sales_violation",
      header: "If Sales Violation",
      cell: ({ row }) => (row.original.if_sales_violation ? "Yes" : "No"),
      size: 120,
    },
    {
      accessorKey: "if_pos_violation",
      header: "If POS Violation",
      cell: ({ row }) => (row.original.if_pos_violation ? "Yes" : "No"),
      size: 120,
    },
    {
      accessorKey: "need_statement_letter",
      header: "Need Statement Letter",
      cell: ({ row }) => (row.original.need_statement_letter ? "Yes" : "No"),
      size: 140,
    },
    {
      accessorKey: "need_work_place_check",
      header: "Need Work Place Check",
      cell: ({ row }) => (row.original.need_work_place_check ? "Yes" : "No"),
      size: 150,
    },
    {
      accessorKey: "need_home_address_check",
      header: "Need Home Address Check",
      cell: ({ row }) => (row.original.need_home_address_check ? "Yes" : "No"),
      size: 160,
    },
    {
      accessorKey: "need_pos_check",
      header: "Need POS Check",
      cell: ({ row }) => (row.original.need_pos_check ? "Yes" : "No"),
      size: 120,
    },
    {
      accessorKey: "need_ktp_dukcapil_check",
      header: "Need KTP Dukcapil Check",
      cell: ({ row }) => (row.original.need_ktp_dukcapil_check ? "Yes" : "No"),
      size: 150,
    },
    { accessorKey: "ktp_address", header: "KTP Address", size: 150 },
    { accessorKey: "work_address", header: "Work Address", size: 150 },
    { accessorKey: "mobile", header: "Mobile", size: 120 },
    { accessorKey: "import_batch", header: "Import Batch", size: 100 },
    {
      accessorKey: "import_date",
      header: "Import Date",
      cell: ({ row }) => formatDateTime(row.original.import_date),
      size: 140,
    },
    {
      accessorKey: "lead_security_name",
      header: "Lead Security",
      cell: ({ row }) => row.original.lead_security_name || "-",
      size: 140,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Task List</h1>
        <p className="text-muted-foreground mt-2">
          Select BI tasks to submit for case investigation approval
        </p>
      </div>

      <Alert>
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          Select one or more tasks and submit for approval. Lead Security will
          review your mapping request.
        </AlertDescription>
      </Alert>

      <Card>
        <CardHeader>
          <CardTitle>Filters</CardTitle>
          <CardDescription>
            Search and filter available BI tasks
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-4">
            <div>
              <Select
                value={filters.area || "all"}
                onValueChange={(value) => handleFilterChange("area", value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="All Areas" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Areas</SelectItem>
                  {areas.map((area) => (
                    <SelectItem key={area} value={area}>
                      {area}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Select
                value={filters.case_type || "all"}
                onValueChange={(value) =>
                  handleFilterChange("case_type", value)
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="All Case Types" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Case Types</SelectItem>
                  {caseTypes.map((type) => (
                    <SelectItem key={type} value={type}>
                      {type}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Select
                value={filters.case_level || "all"}
                onValueChange={(value) =>
                  handleFilterChange("case_level", value)
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="All Case Levels" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Case Levels</SelectItem>
                  {caseLevels.map((level) => (
                    <SelectItem key={level} value={level}>
                      {level}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-end">
              <Button
                variant="outline"
                onClick={() => setFilters({ page: 1, limit: 10 })}
                className="w-full"
              >
                Reset Filters
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Available Tasks</CardTitle>
              <CardDescription>
                Select tasks to submit for case mapping approval
              </CardDescription>
            </div>
            {selectedTasks.length > 0 && (
              <div className="flex items-center gap-4">
                <div className="text-sm text-muted-foreground">
                  <span className="font-semibold text-primary">
                    {selectedTasks.length}
                  </span>{" "}
                  task(s) selected
                </div>
                <Button
                  variant="outline"
                  onClick={handleClearSelected}
                >
                  Clear Selected
                </Button>
                <Button
                  onClick={handleSubmitMapping}
                  disabled={isSubmitting || createMappingMutation.isPending}
                  className="gap-2"
                >
                  <CheckSquare className="h-4 w-4" />
                  {isSubmitting ? "Submitting..." : "Submit Mapping"}
                </Button>
              </div>
            )}
          </div>
          <div className="flex gap-4 mt-4">
            <Badge variant="outline" className="text-sm">
              Total: {tasks.length}
            </Badge>
            <Badge variant="secondary" className="text-sm">
              Selected: {selectedTasks.length}
            </Badge>
            <Badge variant="destructive" className="text-sm">
              Already Mapped: {selectedTasks.length}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading && (
            <div className="flex items-center justify-center py-8">
              <div className="text-muted-foreground">Loading tasks...</div>
            </div>
          )}

          {error && (
            <div className="text-destructive py-8 text-center">
              Failed to load tasks. Please try again.
            </div>
          )}

          {!isLoading && !error && tasks.length === 0 && (
            <div className="flex flex-col items-center justify-center py-8">
              <Filter className="h-12 w-12 text-muted-foreground mb-4" />
              <p className="text-muted-foreground">No tasks found</p>
            </div>
          )}

          {!isLoading && !error && tasks.length > 0 && (
            <DataTable
              columns={columns}
              data={tasks}
              searchPlaceholder="Search task, user, listing, or location..."
              pagination={{
                pageIndex: (filters.page ?? 1) - 1,
                pageSize: filters.limit ?? 10,
              }}
              onPaginationChange={handlePaginationChange}
              pageCount={pagination?.total_pages}
              manualPagination
              totalRows={pagination?.total}
              initialColumnVisibility={DEFAULT_COLUMN_VISIBILITY}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function CaseLevelBadge({ level }: { level: string }) {
  const variants: Record<string, "default" | "secondary" | "destructive"> = {
    LOW: "default",
    MEDIUM: "secondary",
    HIGH: "destructive",
    CRITICAL: "destructive",
  };

  return <Badge variant={variants[level] || "default"}>{level || "N/A"}</Badge>;
}

function formatDateTime(value?: string | null) {
  if (!value) return "-";
  return new Date(value).toLocaleString();
}

