import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ruleService, BusinessRule, RuleCondition, RuleAction } from "@/services/ruleService";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ConditionBuilder } from "./ConditionBuilder";
import { ActionBuilder } from "./ActionBuilder";
import { toast } from "sonner";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingRule: BusinessRule | null;
}

const SCHEDULE_OPTIONS = [
  { value: "", label: "No schedule (manual only)" },
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
];

export function RuleDialog({ open, onOpenChange, editingRule }: Props) {
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [conditionLogic, setConditionLogic] = useState<"AND" | "OR">("AND");
  const [conditions, setConditions] = useState<RuleCondition[]>([]);
  const [actions, setActions] = useState<RuleAction[]>([]);
  const [schedule, setSchedule] = useState("");
  const [isActive, setIsActive] = useState(true);

  useEffect(() => {
    if (editingRule) {
      setName(editingRule.name);
      setDescription(editingRule.description || "");
      setConditionLogic(editingRule.condition_logic);
      setConditions(editingRule.conditions || []);
      setActions(editingRule.actions || []);
      setSchedule(editingRule.schedule || "");
      setIsActive(editingRule.is_active);
    } else {
      setName("");
      setDescription("");
      setConditionLogic("AND");
      setConditions([]);
      setActions([]);
      setSchedule("");
      setIsActive(true);
    }
  }, [editingRule, open]);

  const saveMutation = useMutation({
    mutationFn: () => {
      const body = {
        name,
        description: description || null,
        condition_logic: conditionLogic,
        conditions,
        actions,
        schedule: schedule || null,
        is_active: isActive,
      };
      return editingRule
        ? ruleService.update(editingRule.id, body)
        : ruleService.create(body);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["business-rules"] });
      toast.success(editingRule ? "Rule updated" : "Rule created");
      onOpenChange(false);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const handleSave = () => {
    if (!name.trim()) return toast.error("Rule name is required");
    if (conditions.length === 0) return toast.error("Add at least one condition");
    if (actions.length === 0) return toast.error("Add at least one action");
    saveMutation.mutate();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{editingRule ? "Edit Rule" : "Create New Rule"}</DialogTitle>
        </DialogHeader>

        <Tabs defaultValue="basics" className="mt-2">
          <TabsList className="grid grid-cols-3 w-full">
            <TabsTrigger value="basics">Basics</TabsTrigger>
            <TabsTrigger value="conditions">Conditions ({conditions.length})</TabsTrigger>
            <TabsTrigger value="actions">Actions ({actions.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="basics" className="space-y-4 mt-4">
            <div className="space-y-2">
              <Label>Rule Name *</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g., Senior employee leave bonus" />
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What does this rule do?" rows={2} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Schedule</Label>
                <Select value={schedule} onValueChange={setSchedule}>
                  <SelectTrigger><SelectValue placeholder="Select schedule" /></SelectTrigger>
                  <SelectContent>
                    {SCHEDULE_OPTIONS.map((o) => (
                      <SelectItem key={o.value} value={o.value || "none"}>{o.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Condition Logic</Label>
                <Select value={conditionLogic} onValueChange={(v) => setConditionLogic(v as "AND" | "OR")}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="AND">ALL conditions must match (AND)</SelectItem>
                    <SelectItem value="OR">ANY condition can match (OR)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Switch checked={isActive} onCheckedChange={setIsActive} />
              <Label>Rule is active</Label>
            </div>
          </TabsContent>

          <TabsContent value="conditions" className="mt-4">
            <ConditionBuilder conditions={conditions} onChange={setConditions} />
          </TabsContent>

          <TabsContent value="actions" className="mt-4">
            <ActionBuilder actions={actions} onChange={setActions} />
          </TabsContent>
        </Tabs>

        <DialogFooter className="mt-4">
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleSave} disabled={saveMutation.isPending}>
            {saveMutation.isPending ? "Saving..." : editingRule ? "Update Rule" : "Create Rule"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
