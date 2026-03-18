import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ruleService, BusinessRule } from "@/services/ruleService";
import PageHeader from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, Play, Trash2, Edit, History, Zap, Shield, Clock } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { RuleDialog } from "@/components/rules/RuleDialog";
import { RuleExecutionLogs } from "@/components/rules/RuleExecutionLogs";
import EmptyState from "@/components/shared/EmptyState";
import LoadingSpinner from "@/components/shared/LoadingSpinner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export default function RulesPage() {
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<BusinessRule | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["business-rules"],
    queryFn: () => ruleService.getAll(),
  });

  const toggleMutation = useMutation({
    mutationFn: (id: string) => ruleService.toggle(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["business-rules"] });
      toast.success("Rule status updated");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => ruleService.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["business-rules"] });
      toast.success("Rule deleted");
      setDeleteId(null);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const executeMutation = useMutation({
    mutationFn: (id: string) => ruleService.execute(id),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ["rule-logs"] });
      toast.success(`Rule executed: ${result.affected} employees affected`);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const rules = data?.data || [];

  const getConditionSummary = (rule: BusinessRule) => {
    if (!rule.conditions || rule.conditions.length === 0) return "No conditions";
    return rule.conditions
      .map((c) => `${c.module}.${c.field} ${c.operator} ${c.value}`)
      .join(` ${rule.condition_logic} `);
  };

  const getActionSummary = (rule: BusinessRule) => {
    if (!rule.actions || rule.actions.length === 0) return "No actions";
    return rule.actions.map((a) => {
      switch (a.type) {
        case "send_notification": return "Send notification";
        case "update_employee_field": return `Update ${a.target_field}`;
        case "update_leave_balance": return `Adjust leave by ${a.target_value}`;
        case "apply_payroll_adjustment": return `Payroll deduction: ${a.target_value}`;
        case "flag_for_review": return "Flag for review";
        default: return a.type;
      }
    }).join(", ");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Business Rule Engine"
        subtitle="Define and manage automated business rules"
        action={{
          label: "Create Rule",
          icon: Plus,
          onClick: () => { setEditingRule(null); setDialogOpen(true); },
        }}
      />

      <Tabs defaultValue="rules">
        <TabsList>
          <TabsTrigger value="rules">
            <Zap className="w-4 h-4 mr-1" /> Rules ({rules.length})
          </TabsTrigger>
          <TabsTrigger value="logs">
            <History className="w-4 h-4 mr-1" /> Execution Logs
          </TabsTrigger>
        </TabsList>

        <TabsContent value="rules" className="space-y-4 mt-4">
          {isLoading ? (
            <LoadingSpinner size="lg" />
          ) : rules.length === 0 ? (
            <EmptyState
              icon={Shield}
              title="No rules defined"
              description="Create your first business rule to automate HR processes"
            />
          ) : (
            <div className="grid gap-4">
              {rules.map((rule) => (
                <Card key={rule.id} className={!rule.is_active ? "opacity-60" : ""}>
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div className="space-y-1 flex-1">
                        <div className="flex items-center gap-2">
                          <CardTitle className="text-base">{rule.name}</CardTitle>
                          <Badge variant={rule.is_active ? "default" : "secondary"}>
                            {rule.is_active ? "Active" : "Inactive"}
                          </Badge>
                          {rule.schedule && (
                            <Badge variant="outline" className="gap-1">
                              <Clock className="w-3 h-3" /> Scheduled
                            </Badge>
                          )}
                        </div>
                        {rule.description && (
                          <p className="text-sm text-muted-foreground">{rule.description}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={rule.is_active}
                          onCheckedChange={() => toggleMutation.mutate(rule.id)}
                        />
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="grid md:grid-cols-2 gap-4 text-sm">
                      <div>
                        <p className="font-medium text-muted-foreground mb-1">Conditions ({rule.condition_logic})</p>
                        <p className="text-xs bg-muted/50 p-2 rounded font-mono break-all">{getConditionSummary(rule)}</p>
                      </div>
                      <div>
                        <p className="font-medium text-muted-foreground mb-1">Actions</p>
                        <p className="text-xs bg-muted/50 p-2 rounded">{getActionSummary(rule)}</p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between mt-4 pt-3 border-t">
                      <span className="text-xs text-muted-foreground">
                        Created {format(new Date(rule.created_at), "MMM d, yyyy")}
                      </span>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => { setEditingRule(rule); setDialogOpen(true); }}
                        >
                          <Edit className="w-3.5 h-3.5 mr-1" /> Edit
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => executeMutation.mutate(rule.id)}
                          disabled={executeMutation.isPending}
                        >
                          <Play className="w-3.5 h-3.5 mr-1" /> Run Now
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-destructive hover:text-destructive"
                          onClick={() => setDeleteId(rule.id)}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="logs" className="mt-4">
          <RuleExecutionLogs />
        </TabsContent>
      </Tabs>

      <RuleDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        editingRule={editingRule}
      />

      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Rule</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete this rule and all its execution logs.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => deleteId && deleteMutation.mutate(deleteId)}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
