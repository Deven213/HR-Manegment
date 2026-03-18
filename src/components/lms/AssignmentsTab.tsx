import { useState } from "react";
import { useAssignments, useAssignmentMutations, useCourses } from "@/hooks/useLMS";
import { useAuth } from "@/contexts/AuthContext";
import { isHROrAdmin } from "@/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import DataTable, { type Column } from "@/components/shared/DataTable";
import { Plus, Trash2 } from "lucide-react";
import { TableSkeleton } from "@/components/shared/skeletons";
import { employeeService } from "@/services/employeeService";
import { useQuery } from "@tanstack/react-query";
import type { CourseAssignment } from "@/services/lmsService";

const STATUS_COLORS: Record<string, string> = {
  assigned: "bg-blue-100 text-blue-800",
  in_progress: "bg-yellow-100 text-yellow-800",
  completed: "bg-green-100 text-green-800",
  overdue: "bg-red-100 text-red-800",
};

export default function AssignmentsTab() {
  const { user } = useAuth();
  const canManage = isHROrAdmin(user?.role) || user?.role === "manager" || user?.role === "director";
  const [dialogOpen, setDialogOpen] = useState(false);
  const [courseId, setCourseId] = useState("");
  const [employeeIds, setEmployeeIds] = useState<string[]>([]);
  const [dueDate, setDueDate] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const params: Record<string, string> = {};
  if (statusFilter) params.status = statusFilter;

  const { data, isLoading } = useAssignments(params);
  const { data: courses } = useCourses();
  const { data: employees } = useQuery({
    queryKey: ["employees-list"],
    queryFn: () => employeeService.getAll(),
  });
  const { createAssignment, deleteAssignment } = useAssignmentMutations();

  const handleAssign = () => {
    createAssignment.mutate({ course_id: courseId, employee_ids: employeeIds, due_date: dueDate || undefined }, {
      onSuccess: () => {
        setDialogOpen(false);
        setCourseId("");
        setEmployeeIds([]);
        setDueDate("");
      },
    });
  };

  const columns: Column<CourseAssignment>[] = [
    {
      key: "course",
      header: "Course",
      render: (row) => <span className="font-medium">{row.courses?.title || "—"}</span>,
    },
    ...(canManage ? [{
      key: "employee",
      header: "Employee",
      render: (row: CourseAssignment) => row.employees?.name || "—",
    }] : []),
    {
      key: "status",
      header: "Status",
      render: (row) => (
        <Badge variant="secondary" className={STATUS_COLORS[row.status] || ""}>
          {row.status.replace("_", " ")}
        </Badge>
      ),
    },
    {
      key: "due_date",
      header: "Due Date",
      render: (row) => {
        if (!row.due_date) return "—";
        const isOverdue = new Date(row.due_date) < new Date() && row.status !== "completed";
        return <span className={isOverdue ? "text-destructive font-medium" : ""}>{new Date(row.due_date).toLocaleDateString()}</span>;
      },
    },
    {
      key: "completed_at",
      header: "Completed",
      render: (row) => row.completed_at ? new Date(row.completed_at).toLocaleDateString() : "—",
    },
    ...(canManage ? [{
      key: "actions",
      header: "Actions",
      render: (row: CourseAssignment) => (
        <Button size="sm" variant="ghost" className="text-destructive" onClick={() => deleteAssignment.mutate(row.id)}>
          <Trash2 className="w-3.5 h-3.5" />
        </Button>
      ),
    }] : []),
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v === "all" ? "" : v)}>
          <SelectTrigger className="w-[160px]"><SelectValue placeholder="All Statuses" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="assigned">Assigned</SelectItem>
            <SelectItem value="in_progress">In Progress</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
          </SelectContent>
        </Select>

        {canManage && (
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button><Plus className="w-4 h-4 mr-2" /> Assign Course</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Assign Course to Employees</DialogTitle></DialogHeader>
              <div className="space-y-3">
                <div>
                  <Label>Course</Label>
                  <Select value={courseId} onValueChange={setCourseId}>
                    <SelectTrigger><SelectValue placeholder="Select course" /></SelectTrigger>
                    <SelectContent>
                      {courses?.data.map(c => <SelectItem key={c.id} value={c.id}>{c.title}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Employees</Label>
                  <div className="border rounded-md p-2 max-h-40 overflow-y-auto space-y-1">
                    {employees?.data.map((emp: any) => (
                      <label key={emp.id} className="flex items-center gap-2 text-sm cursor-pointer hover:bg-muted/50 p-1 rounded">
                        <input
                          type="checkbox"
                          checked={employeeIds.includes(emp.id)}
                          onChange={(e) => {
                            if (e.target.checked) setEmployeeIds([...employeeIds, emp.id]);
                            else setEmployeeIds(employeeIds.filter(id => id !== emp.id));
                          }}
                        />
                        {emp.name}
                      </label>
                    ))}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">{employeeIds.length} selected</p>
                </div>
                <div><Label>Due Date (optional)</Label><Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} /></div>
                <Button onClick={handleAssign} disabled={!courseId || employeeIds.length === 0 || createAssignment.isPending} className="w-full">
                  {createAssignment.isPending ? "Assigning..." : `Assign to ${employeeIds.length} employee(s)`}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {isLoading ? <TableSkeleton /> : (
        <DataTable columns={columns} data={data?.data || []} keyExtractor={(r) => r.id} />
      )}
    </div>
  );
}
