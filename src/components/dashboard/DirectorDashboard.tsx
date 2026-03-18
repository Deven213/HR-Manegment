import StatCard from "@/components/shared/StatCard";
import StatusBadge from "@/components/shared/StatusBadge";
import { CalendarDays, Clock, CheckCircle, XCircle } from "lucide-react";
import { useLeaveRequests } from "@/hooks/useSupabaseQuery";
import { ApprovalChain } from "@/components/leave/WorkflowComponents";
import { Link } from "react-router-dom";

export default function DirectorDashboard() {
  const { data: leaveRequests = [] } = useLeaveRequests();

  const pendingForDirector = leaveRequests.filter(l => l.current_approver_role === "director" && l.status === "pending");
  const approvedCount = leaveRequests.filter(l => l.status === "approved").length;
  const rejectedCount = leaveRequests.filter(l => l.status === "rejected").length;

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard title="Awaiting My Approval" value={pendingForDirector.length} icon={Clock} color="warning" delay={0} />
        <StatCard title="Total Leave Requests" value={leaveRequests.length} icon={CalendarDays} color="primary" delay={0.05} />
        <StatCard title="Approved" value={approvedCount} icon={CheckCircle} color="success" delay={0.1} />
        <StatCard title="Rejected" value={rejectedCount} icon={XCircle} color="destructive" delay={0.15} />
      </div>

      <div className="stat-card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold">Pending Director Approval</h3>
          <Link to="/leave" className="text-xs text-primary hover:underline">View All Leaves</Link>
        </div>
        <div className="space-y-3">
          {pendingForDirector.map((lr) => (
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
          {pendingForDirector.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-4">No pending approvals</p>
          )}
        </div>
      </div>
    </>
  );
}
