import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useTimesheetEntries, useReviewTimesheet } from "@/hooks/useTimesheetQuery";
import { toast } from "sonner";
import { Check, X, Clock, Download } from "lucide-react";

interface Timesheet {
  id: string;
  month: string;
  status: string;
  total_hours: number;
  employees?: { name: string } | null;
  submitted_at?: string;
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  timesheet: Timesheet | null;
}

export default function TimesheetReviewDialog({ open, onOpenChange, timesheet }: Props) {
  const { data: entriesData, isLoading } = useTimesheetEntries(timesheet?.id || null);
  const review = useReviewTimesheet();
  const [comment, setComment] = useState("");

  const entries = entriesData?.data || [];

  const handleReview = (decision: "approve" | "reject") => {
    if (!timesheet) return;
    if (decision === "reject" && !comment.trim()) {
      return toast.error("Please provide a reason for rejection");
    }
    review.mutate(
      { timesheetId: timesheet.id, decision, comment: comment.trim() || undefined },
      {
        onSuccess: () => {
          toast.success(`Timesheet ${decision === "approve" ? "approved" : "rejected"}`);
          setComment("");
          onOpenChange(false);
        },
        onError: (e) => toast.error(e.message),
      }
    );
  };

  if (!timesheet) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-primary" />
            Review Timesheet — {timesheet.employees?.name} ({timesheet.month})
          </DialogTitle>
        </DialogHeader>

        <div className="flex gap-4 mb-4">
          <div className="px-3 py-2 rounded-lg bg-muted text-sm">
            <span className="text-muted-foreground">Total Hours:</span>{" "}
            <span className="font-semibold">{Number(timesheet.total_hours).toFixed(1)}h</span>
          </div>
          <div className="px-3 py-2 rounded-lg bg-muted text-sm">
            <span className="text-muted-foreground">Status:</span>{" "}
            <Badge variant="secondary">{timesheet.status}</Badge>
          </div>
        </div>

        {isLoading ? (
          <p className="text-muted-foreground text-sm">Loading entries...</p>
        ) : entries.length === 0 ? (
          <p className="text-muted-foreground text-sm">No entries found.</p>
        ) : (
          <div className="border rounded-lg overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Project</TableHead>
                  <TableHead>Task</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead className="text-right">Hours</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {entries.map((entry: any) => (
                  <TableRow key={entry.id}>
                    <TableCell className="whitespace-nowrap">{entry.date}</TableCell>
                    <TableCell>{entry.projects?.name || "—"}</TableCell>
                    <TableCell className="max-w-[200px] truncate">{entry.task_description}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="capitalize">{entry.work_type}</Badge>
                    </TableCell>
                    <TableCell className="text-right font-medium">{Number(entry.hours_worked).toFixed(1)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        {/* Download button for approved/any viewed timesheet */}
        {entries.length > 0 && (
          <div className="mt-4">
            <Button
              variant="outline"
              onClick={() => {
                const headers = ["Date", "Project", "Task", "Type", "Hours"];
                const rows = entries.map((e: any) => [
                  e.date,
                  e.projects?.name || "—",
                  `"${e.task_description.replace(/"/g, '""')}"`,
                  e.work_type,
                  Number(e.hours_worked).toFixed(1),
                ]);
                const total = entries.reduce((s: number, e: any) => s + Number(e.hours_worked), 0);
                rows.push(["", "", "", "TOTAL", total.toFixed(1)]);
                const csv = [headers.join(","), ...rows.map((r: string[]) => r.join(","))].join("\n");
                const blob = new Blob([csv], { type: "text/csv" });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = `timesheet-${timesheet.employees?.name || "employee"}-${timesheet.month}.csv`;
                a.click();
                URL.revokeObjectURL(url);
                toast.success("Downloaded");
              }}
            >
              <Download className="w-4 h-4 mr-1" /> Download CSV
            </Button>
          </div>
        )}

        {timesheet.status === "submitted" && (
          <>
            <div className="space-y-2 mt-4">
              <Label>Review Comment</Label>
              <Textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Add a comment (required for rejection)..."
                rows={3}
              />
            </div>
            <DialogFooter className="gap-2">
              <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
              <Button
                variant="destructive"
                onClick={() => handleReview("reject")}
                disabled={review.isPending}
              >
                <X className="w-4 h-4 mr-1" /> Reject
              </Button>
              <Button
                onClick={() => handleReview("approve")}
                disabled={review.isPending}
              >
                <Check className="w-4 h-4 mr-1" /> Approve
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
