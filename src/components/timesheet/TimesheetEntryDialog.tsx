import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useProjects } from "@/hooks/useSupabaseQuery";
import { useAddTimesheetEntry, useUpdateTimesheetEntry } from "@/hooks/useTimesheetQuery";
import { toast } from "sonner";

const WORK_TYPES = [
  { value: "development", label: "Development" },
  { value: "testing", label: "Testing" },
  { value: "meeting", label: "Meeting" },
  { value: "research", label: "Research" },
  { value: "documentation", label: "Documentation" },
  { value: "other", label: "Other" },
];

interface EntryToEdit {
  id: string;
  date: string;
  project_id?: string | null;
  task_description: string;
  hours_worked: number;
  work_type: string;
  comments?: string | null;
  projects?: { name: string } | null;
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultDate?: string;
  editEntry?: EntryToEdit | null;
}

export default function TimesheetEntryDialog({ open, onOpenChange, defaultDate, editEntry }: Props) {
  const { data: projects } = useProjects();
  const addEntry = useAddTimesheetEntry();
  const updateEntry = useUpdateTimesheetEntry();

  const isEditing = !!editEntry;

  const [date, setDate] = useState("");
  const [projectId, setProjectId] = useState("");
  const [taskDescription, setTaskDescription] = useState("");
  const [hoursWorked, setHoursWorked] = useState("");
  const [workType, setWorkType] = useState("development");
  const [comments, setComments] = useState("");

  useEffect(() => {
    if (editEntry) {
      setDate(editEntry.date);
      setProjectId(editEntry.project_id || "");
      setTaskDescription(editEntry.task_description);
      setHoursWorked(String(editEntry.hours_worked));
      setWorkType(editEntry.work_type);
      setComments(editEntry.comments || "");
    } else {
      setDate(defaultDate || new Date().toISOString().split("T")[0]);
      setProjectId("");
      setTaskDescription("");
      setHoursWorked("");
      setWorkType("development");
      setComments("");
    }
  }, [editEntry, defaultDate, open]);

  const handleSubmit = () => {
    if (!taskDescription.trim()) return toast.error("Task description is required");
    if (!hoursWorked || Number(hoursWorked) <= 0) return toast.error("Hours must be greater than 0");
    if (Number(hoursWorked) > 24) return toast.error("Hours cannot exceed 24");

    if (isEditing) {
      updateEntry.mutate(
        {
          id: editEntry!.id,
          data: {
            project_id: projectId || null,
            task_description: taskDescription.trim(),
            hours_worked: Number(hoursWorked),
            work_type: workType,
            comments: comments.trim() || null,
          },
        },
        {
          onSuccess: () => {
            toast.success("Entry updated");
            onOpenChange(false);
          },
          onError: (e) => toast.error(e.message),
        }
      );
    } else {
      addEntry.mutate(
        {
          date,
          project_id: projectId || undefined,
          task_description: taskDescription.trim(),
          hours_worked: Number(hoursWorked),
          work_type: workType,
          comments: comments.trim() || undefined,
        },
        {
          onSuccess: (data) => {
            if (data?.warning) {
              toast.warning(data.warning);
            } else {
              toast.success("Timesheet entry added");
            }
            onOpenChange(false);
          },
          onError: (e) => toast.error(e.message),
        }
      );
    }
  };

  const isPending = isEditing ? updateEntry.isPending : addEntry.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit Timesheet Entry" : "Add Timesheet Entry"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Date</Label>
              <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} disabled={isEditing} />
            </div>
            <div className="space-y-2">
              <Label>Hours Worked</Label>
              <Input
                type="number"
                min="0.5"
                max="24"
                step="0.5"
                value={hoursWorked}
                onChange={(e) => setHoursWorked(e.target.value)}
                placeholder="e.g. 8"
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Project</Label>
            <Select value={projectId} onValueChange={setProjectId}>
              <SelectTrigger>
                <SelectValue placeholder="Select project (optional)" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">No Project</SelectItem>
                {projects?.map((p) => (
                  <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Work Type</Label>
            <Select value={workType} onValueChange={setWorkType}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {WORK_TYPES.map((wt) => (
                  <SelectItem key={wt.value} value={wt.value}>{wt.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Task Description</Label>
            <Textarea
              value={taskDescription}
              onChange={(e) => setTaskDescription(e.target.value)}
              placeholder="Describe the work done..."
              rows={3}
            />
          </div>
          <div className="space-y-2">
            <Label>Comments (Optional)</Label>
            <Textarea
              value={comments}
              onChange={(e) => setComments(e.target.value)}
              placeholder="Any additional notes..."
              rows={2}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleSubmit} disabled={isPending}>
            {isPending ? (isEditing ? "Updating..." : "Adding...") : (isEditing ? "Update Entry" : "Add Entry")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
