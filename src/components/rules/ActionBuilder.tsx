import { RuleAction } from "@/services/ruleService";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Trash2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

interface Props {
  actions: RuleAction[];
  onChange: (actions: RuleAction[]) => void;
}

const ACTION_TYPES = [
  { value: "send_notification", label: "Send Notification" },
  { value: "update_employee_field", label: "Update Employee Field" },
  { value: "update_leave_balance", label: "Adjust Leave Balance" },
  { value: "apply_payroll_adjustment", label: "Apply Payroll Deduction" },
  { value: "flag_for_review", label: "Flag for HR Review" },
];

const EMPLOYEE_FIELDS = [
  { value: "status", label: "Status" },
  { value: "role", label: "Role" },
  { value: "employment_type", label: "Employment Type" },
  { value: "salary", label: "Salary" },
  { value: "allowed_leaves_per_month", label: "Monthly Leave Allowance" },
];

export function ActionBuilder({ actions, onChange }: Props) {
  const addAction = () => {
    onChange([...actions, { type: "send_notification", notification_title: "", notification_message: "" }]);
  };

  const updateAction = (index: number, updates: Partial<RuleAction>) => {
    const updated = [...actions];
    updated[index] = { ...updated[index], ...updates };
    onChange(updated);
  };

  const removeAction = (index: number) => {
    onChange(actions.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-3">
      {actions.length === 0 && (
        <p className="text-sm text-muted-foreground text-center py-6">
          No actions yet. Add an action to define what happens when conditions are met.
        </p>
      )}
      {actions.map((action, i) => (
        <Card key={i}>
          <CardContent className="p-3 space-y-3">
            <div className="flex items-end gap-2">
              <div className="flex-1">
                <p className="text-xs text-muted-foreground mb-1">Action Type</p>
                <Select value={action.type} onValueChange={(v) => updateAction(i, { type: v })}>
                  <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {ACTION_TYPES.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <Button size="icon" variant="ghost" className="h-9 w-9 text-destructive" onClick={() => removeAction(i)}>
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>

            {action.type === "send_notification" && (
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label className="text-xs">Title</Label>
                  <Input
                    className="h-9"
                    value={action.notification_title || ""}
                    onChange={(e) => updateAction(i, { notification_title: e.target.value })}
                    placeholder="Warning: Late Attendance"
                  />
                </div>
                <div>
                  <Label className="text-xs">Message (use {"{name}"} for employee name)</Label>
                  <Input
                    className="h-9"
                    value={action.notification_message || ""}
                    onChange={(e) => updateAction(i, { notification_message: e.target.value })}
                    placeholder="Dear {name}, please note..."
                  />
                </div>
              </div>
            )}

            {action.type === "update_employee_field" && (
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label className="text-xs">Field</Label>
                  <Select
                    value={action.target_field || ""}
                    onValueChange={(v) => updateAction(i, { target_field: v })}
                  >
                    <SelectTrigger className="h-9"><SelectValue placeholder="Select field" /></SelectTrigger>
                    <SelectContent>
                      {EMPLOYEE_FIELDS.map((f) => <SelectItem key={f.value} value={f.value}>{f.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-xs">New Value</Label>
                  <Input
                    className="h-9"
                    value={String(action.target_value || "")}
                    onChange={(e) => updateAction(i, { target_value: e.target.value })}
                    placeholder="Enter new value"
                  />
                </div>
              </div>
            )}

            {action.type === "update_leave_balance" && (
              <div>
                <Label className="text-xs">Leave Days Adjustment (positive to add, negative to deduct)</Label>
                <Input
                  className="h-9"
                  type="number"
                  value={String(action.target_value || "")}
                  onChange={(e) => updateAction(i, { target_value: Number(e.target.value) })}
                  placeholder="e.g., 5 or -2"
                />
              </div>
            )}

            {action.type === "apply_payroll_adjustment" && (
              <div>
                <Label className="text-xs">Deduction Amount (₹)</Label>
                <Input
                  className="h-9"
                  type="number"
                  value={String(action.target_value || "")}
                  onChange={(e) => updateAction(i, { target_value: Number(e.target.value) })}
                  placeholder="e.g., 5000"
                />
              </div>
            )}

            {action.type === "flag_for_review" && (
              <p className="text-xs text-muted-foreground">
                This will send a notification to all HR admins flagging the matched employees for review.
              </p>
            )}
          </CardContent>
        </Card>
      ))}
      <Button variant="outline" size="sm" onClick={addAction} className="w-full">
        <Plus className="w-4 h-4 mr-1" /> Add Action
      </Button>
    </div>
  );
}
