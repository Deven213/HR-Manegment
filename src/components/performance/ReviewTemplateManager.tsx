import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { reviewService, type ReviewTemplate, type TemplateCriteria } from "@/services/performanceReviewService";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import { toast } from "sonner";
import { Plus, Trash2, GripVertical, FileText, Edit } from "lucide-react";

interface CriteriaForm {
  key: string;
  label: string;
  description: string;
  weight: number;
}

function generateKey(label: string) {
  return label.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/(^_|_$)/g, "");
}

export function ReviewTemplateManager() {
  const qc = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);

  const { data: templates = [], isLoading } = useQuery({
    queryKey: ["review-templates"],
    queryFn: reviewService.getTemplates,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => reviewService.deleteTemplate(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["review-templates"] });
      toast.success("Template deleted");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const editTemplate = editId ? templates.find(t => t.id === editId) : null;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Review Templates</h3>
        <Button size="sm" onClick={() => setShowCreate(true)}>
          <Plus className="w-4 h-4 mr-1" /> New Template
        </Button>
      </div>

      {isLoading ? (
        <p className="text-muted-foreground text-center py-4">Loading...</p>
      ) : templates.length === 0 ? (
        <p className="text-muted-foreground text-center py-8">No templates. Create one to get started.</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {templates.map((t) => (
            <Card key={t.id}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <h4 className="font-semibold text-sm flex items-center gap-2">
                      <FileText className="w-4 h-4 text-primary" />
                      {t.name}
                      {t.is_default && <Badge variant="secondary" className="text-[10px]">Default</Badge>}
                    </h4>
                    {t.description && <p className="text-xs text-muted-foreground mt-1">{t.description}</p>}
                  </div>
                </div>
                <div className="flex gap-2 text-xs text-muted-foreground mb-3">
                  <span>Self: {t.self_weight}%</span>
                  <span>·</span>
                  <span>Manager: {t.manager_weight}%</span>
                  <span>·</span>
                  <span>Peer: {t.peer_weight}%</span>
                </div>
                <p className="text-xs text-muted-foreground mb-3">
                  {t.review_template_criteria?.length || 0} criteria
                </p>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => setEditId(t.id)}>
                    <Edit className="w-3 h-3 mr-1" /> Edit
                  </Button>
                  {!t.is_default && (
                    <Button size="sm" variant="destructive" onClick={() => deleteMutation.mutate(t.id)} disabled={deleteMutation.isPending}>
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <TemplateDialog
        open={showCreate}
        onOpenChange={setShowCreate}
        template={null}
      />

      {editTemplate && (
        <TemplateDialog
          open={!!editId}
          onOpenChange={() => setEditId(null)}
          template={editTemplate}
        />
      )}
    </div>
  );
}

function TemplateDialog({ open, onOpenChange, template }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  template: ReviewTemplate | null;
}) {
  const qc = useQueryClient();
  const isEdit = !!template;

  const [name, setName] = useState(template?.name || "");
  const [description, setDescription] = useState(template?.description || "");
  const [selfWeight, setSelfWeight] = useState(template?.self_weight ?? 30);
  const [managerWeight, setManagerWeight] = useState(template?.manager_weight ?? 50);
  const [peerWeight, setPeerWeight] = useState(template?.peer_weight ?? 20);
  const [criteria, setCriteria] = useState<CriteriaForm[]>(
    template?.review_template_criteria?.map(c => ({
      key: c.key,
      label: c.label,
      description: c.description || "",
      weight: c.weight,
    })) || [{ key: "", label: "", description: "", weight: 1 }]
  );

  const createMutation = useMutation({
    mutationFn: (data: any) => isEdit ? reviewService.updateTemplate(template!.id, data).then(() => ({} as any)) : reviewService.createTemplate(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["review-templates"] });
      toast.success(isEdit ? "Template updated" : "Template created");
      onOpenChange(false);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const addCriteria = () => setCriteria([...criteria, { key: "", label: "", description: "", weight: 1 }]);
  const removeCriteria = (i: number) => setCriteria(criteria.filter((_, idx) => idx !== i));
  const updateCriteria = (i: number, field: keyof CriteriaForm, value: string | number) => {
    const updated = [...criteria];
    (updated[i] as any)[field] = value;
    if (field === "label" && !isEdit) updated[i].key = generateKey(value as string);
    setCriteria(updated);
  };

  const totalWeight = selfWeight + managerWeight + peerWeight;
  const validCriteria = criteria.filter(c => c.label.trim());

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit Template" : "Create Review Template"}</DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <Label>Template Name</Label>
              <Input value={name} onChange={e => setName(e.target.value)} placeholder="e.g., Technical Review" />
            </div>
            <div className="col-span-2">
              <Label>Description</Label>
              <Textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="Describe this template..." className="min-h-[60px]" />
            </div>
          </div>

          {/* Scoring Weights */}
          <div className="space-y-4 p-4 bg-muted/50 rounded-lg">
            <h4 className="font-semibold text-sm">Scoring Weights {totalWeight !== 100 && <span className="text-destructive">(must total 100%)</span>}</h4>
            <div className="space-y-3">
              <div className="flex items-center gap-4">
                <Label className="w-24 text-xs">Self Review</Label>
                <Slider value={[selfWeight]} min={0} max={100} step={5} onValueChange={([v]) => setSelfWeight(v)} className="flex-1" />
                <span className="w-12 text-sm font-medium text-right">{selfWeight}%</span>
              </div>
              <div className="flex items-center gap-4">
                <Label className="w-24 text-xs">Manager</Label>
                <Slider value={[managerWeight]} min={0} max={100} step={5} onValueChange={([v]) => setManagerWeight(v)} className="flex-1" />
                <span className="w-12 text-sm font-medium text-right">{managerWeight}%</span>
              </div>
              <div className="flex items-center gap-4">
                <Label className="w-24 text-xs">Peer</Label>
                <Slider value={[peerWeight]} min={0} max={100} step={5} onValueChange={([v]) => setPeerWeight(v)} className="flex-1" />
                <span className="w-12 text-sm font-medium text-right">{peerWeight}%</span>
              </div>
            </div>
          </div>

          {/* Criteria */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-semibold text-sm">Evaluation Criteria ({validCriteria.length})</h4>
              <Button size="sm" variant="outline" onClick={addCriteria}>
                <Plus className="w-3 h-3 mr-1" /> Add Criterion
              </Button>
            </div>

            {criteria.map((c, i) => (
              <Card key={i}>
                <CardContent className="p-3 space-y-2">
                  <div className="flex items-center gap-2">
                    <GripVertical className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                    <Input
                      placeholder="Criterion label (e.g., Technical Skills)"
                      value={c.label}
                      onChange={e => updateCriteria(i, "label", e.target.value)}
                      className="flex-1"
                    />
                    <Input
                      type="number"
                      placeholder="Weight"
                      value={c.weight}
                      onChange={e => updateCriteria(i, "weight", parseInt(e.target.value) || 1)}
                      className="w-20"
                      min={1}
                      max={10}
                    />
                    {criteria.length > 1 && (
                      <Button size="icon" variant="ghost" onClick={() => removeCriteria(i)} className="flex-shrink-0">
                        <Trash2 className="w-4 h-4 text-destructive" />
                      </Button>
                    )}
                  </div>
                  <Input
                    placeholder="Description (optional)"
                    value={c.description}
                    onChange={e => updateCriteria(i, "description", e.target.value)}
                    className="text-sm"
                  />
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button
            onClick={() => createMutation.mutate({
              name,
              description,
              self_weight: selfWeight,
              manager_weight: managerWeight,
              peer_weight: peerWeight,
              criteria: validCriteria.map(c => ({
                key: c.key || generateKey(c.label),
                label: c.label,
                description: c.description,
                weight: c.weight,
              })),
            })}
            disabled={!name || validCriteria.length === 0 || totalWeight !== 100 || createMutation.isPending}
          >
            {createMutation.isPending ? "Saving..." : isEdit ? "Update Template" : "Create Template"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
