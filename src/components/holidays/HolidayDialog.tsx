import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { useCreateHoliday, useUpdateHoliday } from "@/hooks/useHolidays";
import { useDepartments } from "@/hooks/useSupabaseQuery";
import type { Holiday } from "@/hooks/useHolidays";
import { toast } from "sonner";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  holiday: Holiday | null;
}

export default function HolidayDialog({ open, onOpenChange, holiday }: Props) {
  const createHoliday = useCreateHoliday();
  const updateHoliday = useUpdateHoliday();
  const { data: departments = [] } = useDepartments();
  const isEdit = !!holiday;

  const [form, setForm] = useState({
    name: "", date: "", holiday_type: "national", description: "",
    applicable_location: "", applicable_department_id: "",
  });

  useEffect(() => {
    if (holiday) {
      setForm({
        name: holiday.name,
        date: holiday.date,
        holiday_type: holiday.holiday_type,
        description: holiday.description || "",
        applicable_location: holiday.applicable_location || "",
        applicable_department_id: holiday.applicable_department_id || "",
      });
    } else {
      setForm({ name: "", date: "", holiday_type: "national", description: "", applicable_location: "", applicable_department_id: "" });
    }
  }, [holiday, open]);

  const handleSubmit = async () => {
    if (!form.name || !form.date) {
      toast.error("Name and date are required");
      return;
    }
    try {
      const payload: any = {
        name: form.name,
        date: form.date,
        holiday_type: form.holiday_type,
        description: form.description || undefined,
        applicable_location: form.applicable_location || undefined,
        applicable_department_id: form.applicable_department_id || undefined,
      };
      if (isEdit) {
        await updateHoliday.mutateAsync({ id: holiday!.id, data: payload });
        toast.success("Holiday updated");
      } else {
        await createHoliday.mutateAsync(payload);
        toast.success("Holiday created");
      }
      onOpenChange(false);
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const isPending = createHoliday.isPending || updateHoliday.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit Holiday" : "Add Holiday"}</DialogTitle>
          <DialogDescription>{isEdit ? "Modify holiday details." : "Add a new company holiday."}</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Holiday Name *</Label>
            <Input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} placeholder="e.g. Republic Day" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Date *</Label>
              <Input type="date" value={form.date} onChange={e => setForm(p => ({ ...p, date: e.target.value }))} />
            </div>
            <div className="space-y-2">
              <Label>Type</Label>
              <Select value={form.holiday_type} onValueChange={v => setForm(p => ({ ...p, holiday_type: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="national">National Holiday</SelectItem>
                  <SelectItem value="company">Company Holiday</SelectItem>
                  <SelectItem value="optional">Optional Holiday</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label>Description</Label>
            <Textarea value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} placeholder="Brief description..." />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Location (optional)</Label>
              <Input value={form.applicable_location} onChange={e => setForm(p => ({ ...p, applicable_location: e.target.value }))} placeholder="e.g. All offices" />
            </div>
            <div className="space-y-2">
              <Label>Department (optional)</Label>
              <Select value={form.applicable_department_id || "all"} onValueChange={v => setForm(p => ({ ...p, applicable_department_id: v === "all" ? "" : v }))}>
                <SelectTrigger><SelectValue placeholder="All departments" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All departments</SelectItem>
                  {departments.map(d => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button onClick={handleSubmit} disabled={isPending}>
              {isPending ? "Saving..." : isEdit ? "Update" : "Create"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
