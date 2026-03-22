"use client";

import { useMemo, useState } from "react";
import type { Dispatch, ReactNode, SetStateAction } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { masterDataService } from "@/services/master-data-service";
import type {
  CaseResult,
  EvidenceCheck,
  HomeVisitResult,
  MasterResultPayload,
  OverallResult,
  RecommendActionPOS,
  RecommendActionSC,
  RecommendCollectionAction,
  RiskCategory,
  RiskCategoryPayload,
  RiskDetailCategory,
  RiskDetailPayload,
} from "@/types/master-data";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type MasterResultContext =
  | "home"
  | "overall"
  | "recommend-sc"
  | "recommend-pos"
  | "recommend-collection"
  | "evidence-check"
  | "case-result";

type DeleteContext = MasterResultContext | "risk" | "risk-detail";

type MasterResultItem =
  | HomeVisitResult
  | OverallResult
  | RecommendActionSC
  | RecommendActionPOS
  | RecommendCollectionAction
  | EvidenceCheck
  | CaseResult;

const sections = [
  { key: "home-visit", label: "Home Visit", group: "Investigation" },
  { key: "overall", label: "Overall", group: "Investigation" },
  { key: "risk-category", label: "Risk Category", group: "Risk" },
  { key: "risk-detail", label: "Risk Detail", group: "Risk" },
  { key: "recommend-sc", label: "Action SC", group: "Lead Review" },
  { key: "recommend-pos", label: "Action POS", group: "Lead Review" },
  { key: "recommend-collection", label: "Collection", group: "Lead Review" },
  { key: "evidence-check", label: "Evidence", group: "Lead Review" },
  { key: "case-result", label: "Case Result", group: "Lead Review" },
] as const;

export default function MasterDataPage() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("home-visit");

  const [openMasterDialog, setOpenMasterDialog] = useState(false);
  const [masterContext, setMasterContext] = useState<MasterResultContext>("home");
  const [editingMaster, setEditingMaster] = useState<MasterResultItem | null>(null);
  const [masterForm, setMasterForm] = useState<MasterResultPayload>({ code: "", name: "", description: "", is_active: true });

  const [openRiskDialog, setOpenRiskDialog] = useState(false);
  const [editingRisk, setEditingRisk] = useState<RiskCategory | null>(null);
  const [riskForm, setRiskForm] = useState<RiskCategoryPayload>({ code: "", name: "" });

  const [openRiskDetailDialog, setOpenRiskDetailDialog] = useState(false);
  const [editingRiskDetail, setEditingRiskDetail] = useState<RiskDetailCategory | null>(null);
  const [riskDetailForm, setRiskDetailForm] = useState<RiskDetailPayload>({ risk_category_id: "", code: "", name: "" });

  const home = useQuery({ queryKey: ["master-data", "home-visit"], queryFn: () => masterDataService.listHomeVisitResults() });
  const overall = useQuery({ queryKey: ["master-data", "overall"], queryFn: () => masterDataService.listOverallResults() });
  const recommendSC = useQuery({ queryKey: ["master-data", "recommend-sc"], queryFn: () => masterDataService.listRecommendActionSC() });
  const recommendPOS = useQuery({ queryKey: ["master-data", "recommend-pos"], queryFn: () => masterDataService.listRecommendActionPOS() });
  const recommendCollection = useQuery({ queryKey: ["master-data", "recommend-collection"], queryFn: () => masterDataService.listRecommendCollectionActions() });
  const evidence = useQuery({ queryKey: ["master-data", "evidence-check"], queryFn: () => masterDataService.listEvidenceChecks() });
  const caseResult = useQuery({ queryKey: ["master-data", "case-result"], queryFn: () => masterDataService.listCaseResults() });
  const risk = useQuery({ queryKey: ["master-data", "risk-category"], queryFn: () => masterDataService.listRiskCategories() });
  const riskDetail = useQuery({ queryKey: ["master-data", "risk-detail"], queryFn: () => masterDataService.listRiskDetailCategories() });

  const riskOptions = useMemo(() => risk.data?.data || [], [risk.data]);
  const refreshAll = () => queryClient.invalidateQueries({ queryKey: ["master-data"] });

  const masterMutation = useMutation({
    mutationFn: async () => {
      if (masterContext === "home") return editingMaster ? masterDataService.updateHomeVisitResult(editingMaster.id, masterForm) : masterDataService.createHomeVisitResult(masterForm);
      if (masterContext === "overall") return editingMaster ? masterDataService.updateOverallResult(editingMaster.id, masterForm) : masterDataService.createOverallResult(masterForm);
      if (masterContext === "recommend-sc") return editingMaster ? masterDataService.updateRecommendActionSC(editingMaster.id, masterForm) : masterDataService.createRecommendActionSC(masterForm);
      if (masterContext === "recommend-pos") return editingMaster ? masterDataService.updateRecommendActionPOS(editingMaster.id, masterForm) : masterDataService.createRecommendActionPOS(masterForm);
      if (masterContext === "recommend-collection") return editingMaster ? masterDataService.updateRecommendCollectionAction(editingMaster.id, masterForm) : masterDataService.createRecommendCollectionAction(masterForm);
      if (masterContext === "evidence-check") return editingMaster ? masterDataService.updateEvidenceCheck(editingMaster.id, masterForm) : masterDataService.createEvidenceCheck(masterForm);
      return editingMaster ? masterDataService.updateCaseResult(editingMaster.id, masterForm) : masterDataService.createCaseResult(masterForm);
    },
    onSuccess: () => {
      toast.success(editingMaster ? "Master data updated" : "Master data created");
      setOpenMasterDialog(false);
      setEditingMaster(null);
      setMasterForm({ code: "", name: "", description: "", is_active: true });
      refreshAll();
    },
    onError: (err: unknown) => toast.error((err as { message?: string }).message || "Failed to save data"),
  });

  const riskMutation = useMutation({
    mutationFn: async () => editingRisk ? masterDataService.updateRiskCategory(editingRisk.id, riskForm) : masterDataService.createRiskCategory(riskForm),
    onSuccess: () => {
      toast.success(editingRisk ? "Risk category updated" : "Risk category created");
      setOpenRiskDialog(false);
      setEditingRisk(null);
      setRiskForm({ code: "", name: "" });
      refreshAll();
    },
    onError: (err: unknown) => toast.error((err as { message?: string }).message || "Failed to save data"),
  });

  const riskDetailMutation = useMutation({
    mutationFn: async () => editingRiskDetail ? masterDataService.updateRiskDetailCategory(editingRiskDetail.id, riskDetailForm) : masterDataService.createRiskDetailCategory(riskDetailForm),
    onSuccess: () => {
      toast.success(editingRiskDetail ? "Risk detail category updated" : "Risk detail category created");
      setOpenRiskDetailDialog(false);
      setEditingRiskDetail(null);
      setRiskDetailForm({ risk_category_id: "", code: "", name: "" });
      refreshAll();
    },
    onError: (err: unknown) => toast.error((err as { message?: string }).message || "Failed to save data"),
  });

  const deleteMutation = useMutation({
    mutationFn: async ({ type, id }: { type: DeleteContext; id: string }) => {
      if (type === "home") return masterDataService.deleteHomeVisitResult(id);
      if (type === "overall") return masterDataService.deleteOverallResult(id);
      if (type === "recommend-sc") return masterDataService.deleteRecommendActionSC(id);
      if (type === "recommend-pos") return masterDataService.deleteRecommendActionPOS(id);
      if (type === "recommend-collection") return masterDataService.deleteRecommendCollectionAction(id);
      if (type === "evidence-check") return masterDataService.deleteEvidenceCheck(id);
      if (type === "case-result") return masterDataService.deleteCaseResult(id);
      if (type === "risk") return masterDataService.deleteRiskCategory(id);
      return masterDataService.deleteRiskDetailCategory(id);
    },
    onSuccess: () => {
      toast.success("Data deleted");
      refreshAll();
    },
    onError: (err: unknown) => toast.error((err as { message?: string }).message || "Failed to delete data"),
  });

  const masterTitleMap: Record<MasterResultContext, string> = {
    home: "Home Visit Result",
    overall: "Overall Result",
    "recommend-sc": "Recommendation Action SC",
    "recommend-pos": "Recommendation Action POS",
    "recommend-collection": "Recommendation Collection",
    "evidence-check": "Evidence Check",
    "case-result": "Case Result",
  };

  const openMasterCreate = (context: MasterResultContext) => {
    setMasterContext(context);
    setEditingMaster(null);
    setMasterForm({ code: "", name: "", description: "", is_active: true });
    setOpenMasterDialog(true);
  };

  const openMasterEdit = (context: MasterResultContext, item: MasterResultItem) => {
    setMasterContext(context);
    setEditingMaster(item);
    setMasterForm({ code: item.code, name: item.name, description: item.description || "", is_active: item.is_active });
    setOpenMasterDialog(true);
  };

  function renderContent() {
    if (activeTab === "risk-category") {
      return (
        <SectionCard title="Master Risk Category" description="CRUD for risk category taxonomy." onAdd={() => { setEditingRisk(null); setRiskForm({ code: "", name: "" }); setOpenRiskDialog(true); }} loading={risk.isLoading} error={risk.error}>
          <SimpleTable
            headers={["Code", "Name", "Actions"]}
            rows={(risk.data?.data || []).map((item) => [
              item.code,
              item.name || "-",
              <ActionButtons key={item.id} onEdit={() => { setEditingRisk(item); setRiskForm({ code: item.code, name: item.name || "" }); setOpenRiskDialog(true); }} onDelete={() => deleteMutation.mutate({ type: "risk", id: item.id })} />,
            ])}
          />
        </SectionCard>
      );
    }

    if (activeTab === "risk-detail") {
      return (
        <SectionCard title="Master Risk Detail Category" description="CRUD for risk detail categories linked to a risk category." onAdd={() => { setEditingRiskDetail(null); setRiskDetailForm({ risk_category_id: "", code: "", name: "" }); setOpenRiskDetailDialog(true); }} loading={riskDetail.isLoading} error={riskDetail.error}>
          <SimpleTable
            headers={["Risk Category", "Code", "Name", "Actions"]}
            rows={(riskDetail.data?.data || []).map((item) => [
              item.risk_category_name || "-",
              item.code,
              item.name || "-",
              <ActionButtons key={item.id} onEdit={() => { setEditingRiskDetail(item); setRiskDetailForm({ risk_category_id: item.risk_category_id, code: item.code, name: item.name || "" }); setOpenRiskDetailDialog(true); }} onDelete={() => deleteMutation.mutate({ type: "risk-detail", id: item.id })} />,
            ])}
          />
        </SectionCard>
      );
    }

    const map = {
      "home-visit": { title: "Master Home Visit", description: "Home visit outcomes.", query: home, ctx: "home" as MasterResultContext, del: "home" as DeleteContext },
      overall: { title: "Master Overall", description: "Overall outcomes.", query: overall, ctx: "overall" as MasterResultContext, del: "overall" as DeleteContext },
      "recommend-sc": { title: "Recommendation Action SC", description: "Lead review action to SC.", query: recommendSC, ctx: "recommend-sc" as MasterResultContext, del: "recommend-sc" as DeleteContext },
      "recommend-pos": { title: "Recommendation Action POS", description: "Lead review action to POS.", query: recommendPOS, ctx: "recommend-pos" as MasterResultContext, del: "recommend-pos" as DeleteContext },
      "recommend-collection": { title: "Recommendation Collection", description: "Lead review action to Collection.", query: recommendCollection, ctx: "recommend-collection" as MasterResultContext, del: "recommend-collection" as DeleteContext },
      "evidence-check": { title: "Evidence Check", description: "Evidence sufficiency options.", query: evidence, ctx: "evidence-check" as MasterResultContext, del: "evidence-check" as DeleteContext },
      "case-result": { title: "Case Result", description: "Lead review case result options.", query: caseResult, ctx: "case-result" as MasterResultContext, del: "case-result" as DeleteContext },
    } as const;

    const selected = map[activeTab as keyof typeof map];
    return (
      <MasterResultSection
        title={selected.title}
        description={selected.description}
        data={(selected.query.data?.data || []) as MasterResultItem[]}
        loading={selected.query.isLoading}
        error={selected.query.error}
        onAdd={() => openMasterCreate(selected.ctx)}
        onEdit={(item) => openMasterEdit(selected.ctx, item)}
        onDelete={(id) => deleteMutation.mutate({ type: selected.del, id })}
      />
    );
  }

  const groupedSections = useMemo(() => {
    const groups: Record<string, Array<(typeof sections)[number]>> = {};
    sections.forEach((item) => {
      if (!groups[item.group]) groups[item.group] = [];
      groups[item.group].push(item);
    });
    return Object.entries(groups);
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Master Data</h1>
        <p className="text-muted-foreground mt-2">Manage global lookup values with grouped horizontal workspace.</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
        <Card className="h-fit">
          <CardHeader>
            <CardTitle className="text-base">Groups</CardTitle>
            <CardDescription>Pilih kategori di kiri.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {groupedSections.map(([group, items]) => (
              <div key={group}>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">{group}</p>
                <div className="space-y-1">
                  {items.map((item) => (
                    <button key={item.key} onClick={() => setActiveTab(item.key)} className={`w-full rounded-lg px-3 py-2 text-left text-sm ${activeTab === item.key ? "bg-primary text-primary-foreground" : "hover:bg-muted"}`}>
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <div>{renderContent()}</div>
      </div>

      <Dialog open={openMasterDialog} onOpenChange={setOpenMasterDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingMaster ? "Edit" : "Create"} {masterTitleMap[masterContext]}</DialogTitle>
            <DialogDescription>Define code, name, description and active status.</DialogDescription>
          </DialogHeader>
          <MasterResultForm form={masterForm} setForm={setMasterForm} />
          <DialogFooter>
            <Button onClick={() => masterMutation.mutate()}>{editingMaster ? "Update" : "Create"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={openRiskDialog} onOpenChange={setOpenRiskDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingRisk ? "Edit" : "Create"} Risk Category</DialogTitle>
            <DialogDescription>Define code and name for risk category.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div><Label>Code</Label><Input value={riskForm.code} onChange={(e) => setRiskForm((p) => ({ ...p, code: e.target.value }))} /></div>
            <div><Label>Name</Label><Input value={riskForm.name} onChange={(e) => setRiskForm((p) => ({ ...p, name: e.target.value }))} /></div>
          </div>
          <DialogFooter><Button onClick={() => riskMutation.mutate()}>{editingRisk ? "Update" : "Create"}</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={openRiskDetailDialog} onOpenChange={setOpenRiskDetailDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingRiskDetail ? "Edit" : "Create"} Risk Detail Category</DialogTitle>
            <DialogDescription>Link detail category to risk category.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Risk Category</Label>
              <Select value={riskDetailForm.risk_category_id} onValueChange={(v) => setRiskDetailForm((p) => ({ ...p, risk_category_id: v }))}>
                <SelectTrigger><SelectValue placeholder="Select risk category" /></SelectTrigger>
                <SelectContent>{riskOptions.map((opt) => (<SelectItem key={opt.id} value={opt.id}>{opt.code} - {opt.name || '-'}</SelectItem>))}</SelectContent>
              </Select>
            </div>
            <div><Label>Code</Label><Input value={riskDetailForm.code} onChange={(e) => setRiskDetailForm((p) => ({ ...p, code: e.target.value }))} /></div>
            <div><Label>Name</Label><Input value={riskDetailForm.name} onChange={(e) => setRiskDetailForm((p) => ({ ...p, name: e.target.value }))} /></div>
          </div>
          <DialogFooter><Button onClick={() => riskDetailMutation.mutate()}>{editingRiskDetail ? "Update" : "Create"}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ActionButtons({ onEdit, onDelete }: { onEdit: () => void; onDelete: () => void }) {
  return (
    <div className="flex gap-2">
      <Button size="sm" variant="outline" onClick={onEdit}><Pencil className="h-4 w-4" /></Button>
      <Button size="sm" variant="destructive" onClick={onDelete}><Trash2 className="h-4 w-4" /></Button>
    </div>
  );
}

function MasterResultSection({
  title,
  description,
  data,
  loading,
  error,
  onAdd,
  onEdit,
  onDelete,
}: {
  title: string;
  description: string;
  data: MasterResultItem[];
  loading: boolean;
  error: unknown;
  onAdd: () => void;
  onEdit: (item: MasterResultItem) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <SectionCard title={title} description={description} onAdd={onAdd} loading={loading} error={error}>
      <SimpleTable
        headers={["Code", "Name", "Description", "Active", "Actions"]}
        rows={data.map((item) => [
          item.code,
          item.name,
          <span key={`${item.id}-description`} className="block max-w-[260px] truncate" title={item.description || "-"}>{item.description || "-"}</span>,
          item.is_active ? "Yes" : "No",
          <ActionButtons key={item.id} onEdit={() => onEdit(item)} onDelete={() => onDelete(item.id)} />,
        ])}
      />
    </SectionCard>
  );
}

function SectionCard({ title, description, onAdd, loading, error, children }: { title: string; description: string; onAdd: () => void; loading: boolean; error: unknown; children: ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>{title}</CardTitle>
            <CardDescription>{description}</CardDescription>
          </div>
          <Button onClick={onAdd} className="gap-2"><Plus className="h-4 w-4" />Add</Button>
        </div>
      </CardHeader>
      <CardContent>
        {loading ? <div className="py-8 text-center text-muted-foreground">Loading...</div> : error ? <div className="flex items-center justify-center gap-2 py-8 text-sm text-destructive"><AlertTriangle className="h-4 w-4" />Failed to load data.</div> : children}
      </CardContent>
    </Card>
  );
}

function SimpleTable({ headers, rows }: { headers: string[]; rows: Array<Array<ReactNode>> }) {
  return (
    <div className="rounded-xl border overflow-hidden">
      <Table className="w-full">
        <TableHeader>
          <TableRow>
            {headers.map((h, idx) => (
              <TableHead
                key={h}
                className={idx === 2 ? "w-[34%] min-w-[220px]" : idx === headers.length - 1 ? "w-[120px]" : ""}
              >
                {h}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.length === 0 ? (
            <TableRow>
              <TableCell colSpan={headers.length} className="text-center text-muted-foreground">No data</TableCell>
            </TableRow>
          ) : rows.map((row, idx) => (
            <TableRow key={idx}>{row.map((cell, i) => <TableCell key={i} className="align-top break-words">{cell}</TableCell>)}</TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function MasterResultForm({ form, setForm }: { form: MasterResultPayload; setForm: Dispatch<SetStateAction<MasterResultPayload>> }) {
  return (
    <div className="space-y-3">
      <div><Label>Code</Label><Input value={form.code} onChange={(e) => setForm((p) => ({ ...p, code: e.target.value }))} /></div>
      <div><Label>Name</Label><Input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} /></div>
      <div><Label>Description</Label><Textarea value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} /></div>
      <div className="flex items-center gap-2">
        <Checkbox checked={form.is_active} onCheckedChange={(v) => setForm((p) => ({ ...p, is_active: !!v }))} />
        <Label>Is Active</Label>
      </div>
    </div>
  );
}






