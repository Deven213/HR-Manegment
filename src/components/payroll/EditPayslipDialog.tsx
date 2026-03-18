import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { useUpdatePayrollRecord } from "@/hooks/useSupabaseQuery";
import type { PayrollRecord } from "@/types";

interface Props {
  record: PayrollRecord | null;
  onClose: () => void;
}

export default function EditPayslipDialog({ record, onClose }: Props) {
  const updateRecord = useUpdatePayrollRecord();
  const [form, setForm] = useState({
    basic_salary: "",
    allowances: "",
    bonus: "",
    deductions: "",
  });

  const isOpen = !!record;

  const handleOpen = () => {
    if (record) {
      setForm({
        basic_salary: String(record.basic_salary),
        allowances: String(record.allowances),
        bonus: String(record.bonus),
        deductions: String(record.deductions),
      });
    }
  };

  const handleSave = async () => {
    if (!record) return;
    try {
      await updateRecord.mutateAsync({
        id: record.id,
        data: {
          basic_salary: Number(form.basic_salary),
          allowances: Number(form.allowances),
          bonus: Number(form.bonus),
          deductions: Number(form.deductions),
        } as any,
      });
      toast.success("Payslip updated successfully");
      onClose();
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const netSalary = Number(form.basic_salary || 0) + Number(form.allowances || 0) + Number(form.bonus || 0) - Number(form.deductions || 0);

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open) onClose(); else handleOpen(); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit Payslip</DialogTitle>
          <DialogDescription>
            {record?.employees?.name} — {record?.month}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Basic Salary</Label>
              <Input type="number" value={form.basic_salary} onChange={(e) => setForm(f => ({ ...f, basic_salary: e.target.value }))} />
            </div>
            <div className="space-y-2">
              <Label>Allowances</Label>
              <Input type="number" value={form.allowances} onChange={(e) => setForm(f => ({ ...f, allowances: e.target.value }))} />
            </div>
            <div className="space-y-2">
              <Label>Bonus</Label>
              <Input type="number" value={form.bonus} onChange={(e) => setForm(f => ({ ...f, bonus: e.target.value }))} />
            </div>
            <div className="space-y-2">
              <Label>Deductions</Label>
              <Input type="number" value={form.deductions} onChange={(e) => setForm(f => ({ ...f, deductions: e.target.value }))} />
            </div>
          </div>
          <div className="p-3 rounded-lg bg-muted/50 flex justify-between items-center">
            <span className="text-sm font-medium">Calculated Net Salary</span>
            <span className="font-mono font-semibold text-lg">${netSalary.toLocaleString()}</span>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSave} disabled={updateRecord.isPending}>
            {updateRecord.isPending ? "Saving..." : "Save Changes"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
