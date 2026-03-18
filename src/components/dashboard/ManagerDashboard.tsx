import StatCard from "@/components/shared/StatCard";
import StatusBadge from "@/components/shared/StatusBadge";
import { Users, Clock, FolderKanban, CheckCircle } from "lucide-react";
import { useEmployees, useLeaveRequests, useTasks } from "@/hooks/useSupabaseQuery";
import { ApprovalChain } from "@/components/leave/WorkflowComponents";
import { Link } from "react-router-dom";

export default function ManagerDashboard() {
  const { data: employees = [] } = useEmployees();
  const { data: leaveRequests = [] } = useLeaveRequests();
  const { data: tasks = [] } = useTasks();

  const pendingForMe = leaveRequests.filter(l => l.current_approver_role === "manager" && l.status === "pending");

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard title="Team Members" value={employees.length} icon={Users} color="primary" delay={0} />
        <StatCard title="Awaiting My Approval" value={pendingForMe.length} icon={Clock} color="warning" delay={0.05} />
        <StatCard title="Active Tasks" value={tasks.filter(t => t.status !== "done").length} icon={FolderKanban} color="accent" delay={0.1} />
        <StatCard title="Completed" value={tasks.filter(t => t.status === "done").length} icon={CheckCircle} color="success" delay={0.15} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="stat-card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold">Pending Leave Approvals</h3>
            <Link to="/leave" className="text-xs text-primary hover:underline">View All</Link>
          </div>
          <div className="space-y-3">
            {pendingForMe.map((lr) => (
              <div key={lr.id} className="p-3 rounded-lg bg-muted/50 space-y-2">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-sm">{lr.employees?.name || "—"}</p>
                    <p className="text-xs text-muted-foreground">
                      {lr.start_date} – {lr.end_date} · {lr.total_days || 0} day(s)
                    </p>
                  </div>
                  <StatusBadge status={lr.workflow_stage || lr.status} variant="leave" />
                </div>
                <ApprovalChain steps={lr.approval_steps || []} />
              </div>
            ))}
            {pendingForMe.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-4">No pending approvals</p>
            )}
          </div>
        </div>
        <div className="stat-card">
          <h3 className="font-semibold mb-4">Team Members</h3>
          <div className="space-y-3">
            {employees.slice(0, 5).map((emp) => (
              <div key={emp.id} className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-medium">
                  {emp.name.split(" ").map(n => n[0]).join("")}
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium">{emp.name}</p>
                  <p className="text-xs text-muted-foreground">{emp.role}</p>
                </div>
                <StatusBadge status={emp.status} />
              </div>
            ))}
            {employees.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No team members</p>}
          </div>
        </div>
      </div>
    </>
  );
}
