import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { reviewService, type ReviewCycle, type ReviewTemplate } from "@/services/performanceReviewService";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Plus, Play, Trash2, Calendar, FileText } from "lucide-react";
import { format } from "date-fns";

export function ReviewCycleManager() {
  const qc = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);

  const { data: cycles = [], isLoading } = useQuery({
    queryKey: ["review-cycles"],
    queryFn: reviewService.getCycles,
  });

  const activateMutation = useMutation({
    mutationFn: (id: string) => reviewService.activateCycle(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["review-cycles"] });
      qc.invalidateQueries({ queryKey: ["review-dashboard"] });
      toast.success("Cycle activated — reviews created for all employees");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => reviewService.deleteCycle(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["review-cycles"] });
      toast.success("Cycle deleted");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Review Cycles</h3>
        <Button size="sm" onClick={() => setShowCreate(true)}>
          <Plus className="w-4 h-4 mr-1" /> New Cycle
        </Button>
      </div>

      {isLoading ? (
        <p className="text-muted-foreground text-center py-4">Loading...</p>
      ) : cycles.length === 0 ? (
        <p className="text-muted-foreground text-center py-8">No review cycles yet. Create one to get started.</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {cycles.map((cycle) => (
            <Card key={cycle.id}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <h4 className="font-semibold text-sm">{cycle.title}</h4>
                    <p className="text-xs text-muted-foreground capitalize">{cycle.period_type} · {cycle.year}</p>
                  </div>
                  <Badge variant={cycle.status === "active" ? "default" : cycle.status === "completed" ? "secondary" : "outline"} className="capitalize">
                    {cycle.status}
                  </Badge>
                </div>
                <div className="flex items-center gap-1 text-xs text-muted-foreground mb-2">
                  <Calendar className="w-3 h-3" />
                  {format(new Date(cycle.start_date), "MMM d")} — {format(new Date(cycle.end_date), "MMM d, yyyy")}
                </div>
                {cycle.review_templates && (
                  <div className="flex items-center gap-1 text-xs text-muted-foreground mb-2">
                    <FileText className="w-3 h-3" />
                    Template: {cycle.review_templates.name}
                  </div>
                )}
                <div className="flex gap-1 text-[10px] text-muted-foreground mb-3">
                  <span>Self {cycle.self_weight}%</span>
                  <span>·</span>
                  <span>Manager {cycle.manager_weight}%</span>
                  <span>·</span>
                  <span>Peer {cycle.peer_weight}%</span>
                </div>
                <div className="flex gap-2">
                  {cycle.status === "draft" && (
                    <>
                      <Button size="sm" variant="default" onClick={() => activateMutation.mutate(cycle.id)} disabled={activateMutation.isPending}>
                        <Play className="w-3 h-3 mr-1" /> Activate
                      </Button>
                      <Button size="sm" variant="destructive" onClick={() => deleteMutation.mutate(cycle.id)} disabled={deleteMutation.isPending}>
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    </>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <CreateCycleDialog open={showCreate} onOpenChange={setShowCreate} />
    </div>
  );
}

function CreateCycleDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const qc = useQueryClient();
  const [form, setForm] = useState({
    title: "",
    period_type: "quarterly",
    year: String(new Date().getFullYear()),
    start_date: "",
    end_date: "",
    template_id: "",
    self_weight: 30,
    manager_weight: 50,
    peer_weight: 20,
  });

  const { data: templates = [] } = useQuery({
    queryKey: ["review-templates"],
    queryFn: reviewService.getTemplates,
  });

  const createMutation = useMutation({
    mutationFn: (data: any) => reviewService.createCycle(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["review-cycles"] });
      toast.success("Review cycle created");
      onOpenChange(false);
      setForm({ title: "", period_type: "quarterly", year: String(new Date().getFullYear()), start_date: "", end_date: "", template_id: "", self_weight: 30, manager_weight: 50, peer_weight: 20 });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const handleTemplateChange = (templateId: string) => {
    setForm(prev => ({ ...prev, template_id: templateId }));
    if (templateId && templateId !== "none") {
      const t = templates.find(t => t.id === templateId);
      if (t) {
        setForm(prev => ({
          ...prev,
          template_id: templateId,
          self_weight: t.self_weight,
          manager_weight: t.manager_weight,
          peer_weight: t.peer_weight,
        }));
      }
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Create Review Cycle</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label>Title</Label>
            <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Q1 2026 Performance Review" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Period Type</Label>
              <Select value={form.period_type} onValueChange={(v) => setForm({ ...form, period_type: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="monthly">Monthly</SelectItem>
                  <SelectItem value="quarterly">Quarterly</SelectItem>
                  <SelectItem value="yearly">Yearly</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Year</Label>
              <Input type="number" value={form.year} onChange={(e) => setForm({ ...form, year: e.target.value })} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Start Date</Label>
              <Input type="date" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} />
            </div>
            <div>
              <Label>End Date</Label>
              <Input type="date" value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} />
            </div>
          </div>

          {/* Template Selection */}
          <div>
            <Label>Review Template</Label>
            <Select value={form.template_id || "none"} onValueChange={handleTemplateChange}>
              <SelectTrigger><SelectValue placeholder="Select template (optional)" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">No Template (use defaults)</SelectItem>
                {templates.map(t => (
                  <SelectItem key={t.id} value={t.id}>{t.name} ({t.review_template_criteria?.length || 0} criteria)</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Scoring Weights */}
          <div className="space-y-3 p-3 bg-muted/50 rounded-lg">
            <h4 className="font-semibold text-xs">Scoring Weights ({form.self_weight + form.manager_weight + form.peer_weight}%)</h4>
            <div className="flex items-center gap-3">
              <Label className="w-20 text-xs">Self</Label>
              <Slider value={[form.self_weight]} min={0} max={100} step={5} onValueChange={([v]) => setForm({ ...form, self_weight: v })} className="flex-1" />
              <span className="w-10 text-xs text-right">{form.self_weight}%</span>
            </div>
            <div className="flex items-center gap-3">
              <Label className="w-20 text-xs">Manager</Label>
              <Slider value={[form.manager_weight]} min={0} max={100} step={5} onValueChange={([v]) => setForm({ ...form, manager_weight: v })} className="flex-1" />
              <span className="w-10 text-xs text-right">{form.manager_weight}%</span>
            </div>
            <div className="flex items-center gap-3">
              <Label className="w-20 text-xs">Peer</Label>
              <Slider value={[form.peer_weight]} min={0} max={100} step={5} onValueChange={([v]) => setForm({ ...form, peer_weight: v })} className="flex-1" />
              <span className="w-10 text-xs text-right">{form.peer_weight}%</span>
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button
            onClick={() => createMutation.mutate({
              ...form,
              year: parseInt(form.year),
              template_id: form.template_id === "none" || !form.template_id ? undefined : form.template_id,
            })}
            disabled={!form.title || !form.start_date || !form.end_date || createMutation.isPending}
          >
            Create Cycle
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
