import { useState, useCallback, useMemo } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { useCreateLeaveRequest } from "@/hooks/useSupabaseQuery";
import { useHolidays } from "@/hooks/useHolidays";
import { toast } from "sonner";

interface ApplyLeaveDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  employeeId: string | null;
  leaveBalance?: number;
}

function calculateDays(start: string, end: string): number {
  if (!start || !end) return 0;
  const s = new Date(start);
  const e = new Date(end);
  return Math.max(1, Math.ceil((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24)) + 1);
}

function getApprovalInfo(days: number): string {
  if (days <= 0) return "";
  if (days <= 2) return "→ Manager approval only";
  if (days <= 10) return "→ Manager approval → HR approval";
  return "→ HR approval → Director approval";
}

export default function ApplyLeaveDialog({ open, onOpenChange, employeeId, leaveBalance = 0 }: ApplyLeaveDialogProps) {
  const createLeave = useCreateLeaveRequest();
  const { data: holidays = [] } = useHolidays(new Date().getFullYear());
  const [form, setForm] = useState({ type: "", start_date: "", end_date: "", reason: "" });

  const totalDays = calculateDays(form.start_date, form.end_date);
  const approvalInfo = getApprovalInfo(totalDays);

  // Check if selected dates overlap with holidays
  const overlappingHolidays = useMemo(() => {
    if (!form.start_date || !form.end_date) return [];
    return holidays.filter(h => h.holiday_type !== "optional" && h.date >= form.start_date && h.date <= form.end_date);
  }, [form.start_date, form.end_date, holidays]);

  const handleSubmit = useCallback(async () => {
    if (!employeeId) {
      toast.error("Your employee profile is not linked. Please contact HR.");
      return;
    }
    if (!form.type || !form.start_date || !form.end_date) {
      toast.error("Please fill all required fields");
      return;
    }
    if (totalDays <= 0) {
      toast.error("End date must be on or after start date");
      return;
    }
    if (overlappingHolidays.length > 0) {
      toast.error(`Selected dates overlap with holidays: ${overlappingHolidays.map(h => h.name).join(", ")}`);
      return;
    }
    try {
      await createLeave.mutateAsync({
        employee_id: employeeId,
        type: form.type,
        start_date: form.start_date,
        end_date: form.end_date,
        reason: form.reason || undefined,
      });
      toast.success("Leave request submitted");
      onOpenChange(false);
      setForm({ type: "", start_date: "", end_date: "", reason: "" });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to submit";
      toast.error(message);
    }
  }, [form, employeeId, totalDays, createLeave, onOpenChange, overlappingHolidays]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Apply for Leave</DialogTitle>
          <DialogDescription>Submit a new leave request for approval.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Leave Type</Label>
            <Select value={form.type} onValueChange={v => setForm(p => ({ ...p, type: v }))}>
              <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="casual">Casual Leave</SelectItem>
                <SelectItem value="sick">Sick Leave</SelectItem>
                <SelectItem value="paid">Paid Leave</SelectItem>
                <SelectItem value="wfh">Work From Home</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Start Date</Label>
              <Input type="date" value={form.start_date} onChange={e => setForm(p => ({ ...p, start_date: e.target.value }))} />
            </div>
            <div className="space-y-2">
              <Label>End Date</Label>
              <Input type="date" value={form.end_date} onChange={e => setForm(p => ({ ...p, end_date: e.target.value }))} />
            </div>
          </div>

          {totalDays > 0 && (
            <div className="rounded-lg border bg-muted/50 p-3 space-y-1">
              <p className="text-sm font-medium">
                Total Days: <span className="text-primary">{totalDays}</span>
                {" · "}
                Balance: <span className={totalDays > leaveBalance ? "text-destructive" : "text-primary"}>{leaveBalance} days remaining</span>
              </p>
              {totalDays > leaveBalance && (
                <p className="text-xs text-destructive font-medium">⚠ Insufficient leave balance</p>
              )}
              <p className="text-xs text-muted-foreground">{approvalInfo}</p>
              {overlappingHolidays.length > 0 && (
                <p className="text-xs text-destructive font-medium">
                  ⚠ Overlaps with: {overlappingHolidays.map(h => `${h.name} (${h.date})`).join(", ")}
                </p>
              )}
            </div>
          )}

          <div className="space-y-2">
            <Label>Reason</Label>
            <Textarea placeholder="Please provide a reason..." value={form.reason} onChange={e => setForm(p => ({ ...p, reason: e.target.value }))} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button onClick={handleSubmit} disabled={createLeave.isPending}>
              {createLeave.isPending ? "Submitting..." : "Submit Request"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
