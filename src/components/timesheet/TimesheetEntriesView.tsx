import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Trash2, Plus, AlertTriangle, ArrowLeft, Download, Pencil } from "lucide-react";
import TimesheetEntryDialog from "./TimesheetEntryDialog";
import { toast } from "sonner";

interface Entry {
  id: string;
  date: string;
  task_description: string;
  hours_worked: number;
  work_type: string;
  comments?: string;
  projects?: { name: string } | null;
}

interface Props {
  entries: Entry[];
  onDeleteEntry: (id: string) => void;
  onBack: () => void;
  timesheetStatus?: string;
  employeeName?: string;
  month?: string;
  showDownload?: boolean;
}

export default function TimesheetEntriesView({ entries, onDeleteEntry, onBack, timesheetStatus, employeeName, month, showDownload }: Props) {
  const [entryDialogOpen, setEntryDialogOpen] = useState(false);
  const [defaultDate, setDefaultDate] = useState<string | undefined>();
  const [editEntry, setEditEntry] = useState<Entry | null>(null);

  const canEdit = !timesheetStatus || timesheetStatus === "draft" || timesheetStatus === "rejected";

  const handleDownloadCSV = () => {
    if (!entries.length) return toast.error("No entries to download");
    const headers = ["Date", "Project", "Task Description", "Work Type", "Hours", "Comments"];
    const rows = entries.map((e) => [
      e.date,
      e.projects?.name || "—",
      `"${e.task_description.replace(/"/g, '""')}"`,
      e.work_type,
      Number(e.hours_worked).toFixed(1),
      `"${(e.comments || "").replace(/"/g, '""')}"`,
    ]);
    const totalHours = entries.reduce((s, e) => s + Number(e.hours_worked), 0);
    rows.push(["", "", "", "TOTAL", totalHours.toFixed(1), ""]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `timesheet-${employeeName || "employee"}-${month || "all"}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Timesheet downloaded");
  };

  // Group entries by date
  const grouped = useMemo(() => {
    const map: Record<string, { entries: Entry[]; total: number }> = {};
    for (const e of entries) {
      if (!map[e.date]) map[e.date] = { entries: [], total: 0 };
      map[e.date].entries.push(e);
      map[e.date].total += Number(e.hours_worked);
    }
    // Sort dates descending
    return Object.entries(map).sort(([a], [b]) => b.localeCompare(a));
  }, [entries]);

  const handleAddForDate = (date: string) => {
    setEditEntry(null);
    setDefaultDate(date);
    setEntryDialogOpen(true);
  };

  const handleAddNew = () => {
    setEditEntry(null);
    setDefaultDate(undefined);
    setEntryDialogOpen(true);
  };

  const handleEdit = (entry: Entry) => {
    setEditEntry(entry);
    setDefaultDate(undefined);
    setEntryDialogOpen(true);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={onBack}>
            <ArrowLeft className="w-4 h-4 mr-1" /> Back
          </Button>
          <h3 className="text-lg font-semibold">Timesheet Entries</h3>
        </div>
        <div className="flex items-center gap-2">
          {showDownload && entries.length > 0 && (
            <Button size="sm" variant="outline" onClick={handleDownloadCSV}>
              <Download className="w-4 h-4 mr-1" /> Download CSV
            </Button>
          )}
          {canEdit && (
            <Button size="sm" onClick={handleAddNew}>
              <Plus className="w-4 h-4 mr-1" /> Add Entry
            </Button>
          )}
        </div>
      </div>

      {entries.length === 0 ? (
        <p className="text-muted-foreground text-sm py-8 text-center">
          No entries yet. Click "Add Entry" to log your first hours.
        </p>
      ) : (
        <div className="space-y-6">
          {grouped.map(([date, { entries: dayEntries, total }]) => (
            <div key={date} className="border rounded-lg overflow-hidden">
              {/* Day header */}
              <div className="flex items-center justify-between px-4 py-2.5 bg-muted/50 border-b">
                <div className="flex items-center gap-3">
                  <span className="font-medium text-sm">
                    {new Date(date + "T00:00:00").toLocaleDateString(undefined, {
                      weekday: "long",
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                    })}
                  </span>
                  {total > 9 && (
                    <span className="inline-flex items-center gap-1 text-xs text-amber-600 dark:text-amber-400">
                      <AlertTriangle className="w-3 h-3" /> Exceeds 9h
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-semibold">{total.toFixed(1)}h total</span>
                  {canEdit && (
                    <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => handleAddForDate(date)}>
                      <Plus className="w-3 h-3 mr-1" /> Add Row
                    </Button>
                  )}
                </div>
              </div>

              {/* Entries table */}
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Project</TableHead>
                    <TableHead>Task Description</TableHead>
                    <TableHead>Work Type</TableHead>
                    <TableHead className="text-right">Hours</TableHead>
                    {canEdit && <TableHead className="w-12"></TableHead>}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {dayEntries.map((entry) => (
                    <TableRow key={entry.id}>
                      <TableCell>{entry.projects?.name || "—"}</TableCell>
                      <TableCell className="max-w-[300px] truncate">{entry.task_description}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="capitalize">{entry.work_type}</Badge>
                      </TableCell>
                      <TableCell className="text-right font-medium">{Number(entry.hours_worked).toFixed(1)}</TableCell>
                      {canEdit && (
                        <TableCell>
                          <div className="flex gap-1">
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-7 w-7 p-0"
                              onClick={() => handleEdit(entry)}
                            >
                              <Pencil className="w-4 h-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-destructive hover:text-destructive h-7 w-7 p-0"
                              onClick={() => onDeleteEntry(entry.id)}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </TableCell>
                      )}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ))}
        </div>
      )}

      <TimesheetEntryDialog open={entryDialogOpen} onOpenChange={setEntryDialogOpen} defaultDate={defaultDate} editEntry={editEntry} />
    </div>
  );
}
