import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { useEmployees, useUpdateSalaryStructure, useSalaryRevisions } from "@/hooks/useSupabaseQuery";
import { ArrowRight, History } from "lucide-react";

interface Props {
  open: boolean;
  onClose: () => void;
}

export default function SalaryStructureDialog({ open, onClose }: Props) {
  const { data: employees } = useEmployees();
  const updateSalary = useUpdateSalaryStructure();
  const [selectedEmployee, setSelectedEmployee] = useState("");
  const [salary, setSalary] = useState("");
  const [allowancePct, setAllowancePct] = useState("");
  const [reason, setReason] = useState("");
  const [showHistory, setShowHistory] = useState(false);

  const { data: revisions } = useSalaryRevisions(selectedEmployee || undefined);

  const selectedEmp = employees?.find(e => e.id === selectedEmployee);

  const handleEmployeeSelect = (empId: string) => {
    setSelectedEmployee(empId);
    const emp = employees?.find(e => e.id === empId);
    if (emp) {
      setSalary(String(emp.salary));
      setAllowancePct(String((emp as any).allowance_pct ?? 10));
    }
    setShowHistory(false);
  };

  const handleSave = async () => {
    if (!selectedEmployee) return;
    try {
      await updateSalary.mutateAsync({
        employee_id: selectedEmployee,
        salary: salary ? Number(salary) : undefined,
        allowance_pct: allowancePct ? Number(allowancePct) : undefined,
        reason: reason || undefined,
      });
      toast.success("Salary structure updated");
      setReason("");
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const allowanceAmt = salary && allowancePct ? Math.round(Number(salary) * Number(allowancePct) / 100) : 0;

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Salary Structure Management</DialogTitle>
          <DialogDescription>
            Update salary, allowance percentage, and track revision history
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label>Employee</Label>
            <Select value={selectedEmployee} onValueChange={handleEmployeeSelect}>
              <SelectTrigger>
                <SelectValue placeholder="Select employee" />
              </SelectTrigger>
              <SelectContent>
                {employees?.map(emp => (
                  <SelectItem key={emp.id} value={emp.id}>{emp.name} ({emp.employee_id})</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {selectedEmployee && (
            <>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Base Salary ($)</Label>
                  <Input type="number" value={salary} onChange={(e) => setSalary(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label>Allowance %</Label>
                  <Input type="number" value={allowancePct} onChange={(e) => setAllowancePct(e.target.value)} min="0" max="100" />
                </div>
              </div>

              <div className="p-3 rounded-lg bg-muted/50 space-y-1">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Base Salary</span>
                  <span className="font-mono">${Number(salary || 0).toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Allowances ({allowancePct}%)</span>
                  <span className="font-mono text-success">+${allowanceAmt.toLocaleString()}</span>
                </div>
                <hr className="border-border" />
                <div className="flex justify-between text-sm font-semibold">
                  <span>Gross Salary</span>
                  <span className="font-mono">${(Number(salary || 0) + allowanceAmt).toLocaleString()}</span>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Reason for Change</Label>
                <Textarea value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Annual increment, promotion, performance bonus..." rows={2} />
              </div>

              <Button
                variant="ghost"
                size="sm"
                className="gap-2"
                onClick={() => setShowHistory(!showHistory)}
              >
                <History className="w-4 h-4" />
                {showHistory ? "Hide" : "Show"} Revision History
              </Button>

              {showHistory && revisions?.data && (
                <div className="border rounded-lg max-h-48 overflow-y-auto">
                  {revisions.data.length === 0 ? (
                    <p className="text-sm text-muted-foreground p-3">No revisions yet</p>
                  ) : (
                    <div className="divide-y divide-border">
                      {revisions.data.map((rev: any) => (
                        <div key={rev.id} className="p-3 text-sm space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-mono">${Number(rev.previous_salary).toLocaleString()}</span>
                            <ArrowRight className="w-3 h-3 text-muted-foreground" />
                            <span className="font-mono font-semibold">${Number(rev.new_salary).toLocaleString()}</span>
                            <span className="text-xs text-muted-foreground ml-auto">
                              {new Date(rev.effective_date).toLocaleDateString()}
                            </span>
                          </div>
                          {rev.previous_allowance_pct !== rev.new_allowance_pct && (
                            <div className="text-xs text-muted-foreground">
                              Allowance: {rev.previous_allowance_pct}% → {rev.new_allowance_pct}%
                            </div>
                          )}
                          {rev.reason && <div className="text-xs text-muted-foreground italic">"{rev.reason}"</div>}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Close</Button>
          <Button onClick={handleSave} disabled={!selectedEmployee || updateSalary.isPending}>
            {updateSalary.isPending ? "Saving..." : "Update Salary"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
