import { RuleCondition } from "@/services/ruleService";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Trash2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

interface Props {
  conditions: RuleCondition[];
  onChange: (conditions: RuleCondition[]) => void;
}

const MODULES = [
  { value: "employee", label: "Employee" },
  { value: "leave", label: "Leave" },
  { value: "payroll", label: "Payroll" },
  { value: "asset", label: "Assets" },
  { value: "task", label: "Tasks" },
];

const FIELDS: Record<string, { value: string; label: string }[]> = {
  employee: [
    { value: "salary", label: "Salary" },
    { value: "experience_years", label: "Experience (years)" },
    { value: "role", label: "Role" },
    { value: "status", label: "Status" },
    { value: "employment_type", label: "Employment Type" },
    { value: "department_name", label: "Department" },
    { value: "allowed_leaves_per_month", label: "Monthly Leave Allowance" },
  ],
  leave: [
    { value: "total_leaves_taken", label: "Total Leaves Taken" },
    { value: "pending_leaves", label: "Pending Leave Requests" },
    { value: "leave_balance", label: "Leave Balance" },
  ],
  payroll: [
    { value: "basic_salary", label: "Basic Salary" },
    { value: "net_salary", label: "Net Salary" },
    { value: "deductions", label: "Deductions" },
    { value: "allowances", label: "Allowances" },
    { value: "bonus", label: "Bonus" },
  ],
  asset: [
    { value: "assigned_assets", label: "Assigned Assets Count" },
  ],
  task: [
    { value: "total_tasks", label: "Total Tasks" },
    { value: "completed_tasks", label: "Completed Tasks" },
    { value: "pending_tasks", label: "Pending Tasks" },
  ],
};

const OPERATORS = [
  { value: "equals", label: "Equals" },
  { value: "not_equals", label: "Not Equals" },
  { value: "greater_than", label: "Greater Than" },
  { value: "less_than", label: "Less Than" },
  { value: "greater_equal", label: "≥ Greater or Equal" },
  { value: "less_equal", label: "≤ Less or Equal" },
  { value: "contains", label: "Contains" },
  { value: "not_contains", label: "Does Not Contain" },
  { value: "is_empty", label: "Is Empty" },
  { value: "is_not_empty", label: "Is Not Empty" },
];

export function ConditionBuilder({ conditions, onChange }: Props) {
  const addCondition = () => {
    onChange([...conditions, { module: "employee", field: "salary", operator: "greater_than", value: "" }]);
  };

  const updateCondition = (index: number, updates: Partial<RuleCondition>) => {
    const updated = [...conditions];
    updated[index] = { ...updated[index], ...updates };
    // Reset field when module changes
    if (updates.module && updates.module !== conditions[index].module) {
      const newFields = FIELDS[updates.module];
      updated[index].field = newFields?.[0]?.value || "";
    }
    onChange(updated);
  };

  const removeCondition = (index: number) => {
    onChange(conditions.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-3">
      {conditions.length === 0 && (
        <p className="text-sm text-muted-foreground text-center py-6">
          No conditions yet. Add a condition to define when this rule triggers.
        </p>
      )}
      {conditions.map((condition, i) => (
        <Card key={i}>
          <CardContent className="p-3">
            <div className="grid grid-cols-[1fr_1fr_1fr_1fr_auto] gap-2 items-end">
              <div>
                <p className="text-xs text-muted-foreground mb-1">Module</p>
                <Select value={condition.module} onValueChange={(v) => updateCondition(i, { module: v })}>
                  <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {MODULES.map((m) => <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-1">Field</p>
                <Select value={condition.field} onValueChange={(v) => updateCondition(i, { field: v })}>
                  <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {(FIELDS[condition.module] || []).map((f) => (
                      <SelectItem key={f.value} value={f.value}>{f.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-1">Operator</p>
                <Select value={condition.operator} onValueChange={(v) => updateCondition(i, { operator: v })}>
                  <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {OPERATORS.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-1">Value</p>
                <Input
                  className="h-9"
                  value={String(condition.value)}
                  onChange={(e) => updateCondition(i, { value: e.target.value })}
                  placeholder="Value"
                  disabled={["is_empty", "is_not_empty"].includes(condition.operator)}
                />
              </div>
              <Button size="icon" variant="ghost" className="h-9 w-9 text-destructive" onClick={() => removeCondition(i)}>
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}
      <Button variant="outline" size="sm" onClick={addCondition} className="w-full">
        <Plus className="w-4 h-4 mr-1" /> Add Condition
      </Button>
    </div>
  );
}
