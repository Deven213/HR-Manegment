import StatCard from "@/components/shared/StatCard";
import StatusBadge from "@/components/shared/StatusBadge";
import { Users, CalendarDays, DollarSign, Package } from "lucide-react";
import { useEmployees, useLeaveRequests, usePayrollRecords, useAssets } from "@/hooks/useSupabaseQuery";
import { ApprovalChain } from "@/components/leave/WorkflowComponents";
import { Link } from "react-router-dom";

export default function HRDashboard() {
  const { data: employees = [] } = useEmployees();
  const { data: leaveRequests = [] } = useLeaveRequests();
  const { data: payrollRecords = [] } = usePayrollRecords();
  const { data: assets = [] } = useAssets();

  const pendingForHR = leaveRequests.filter(l => l.current_approver_role === "hr" && l.status === "pending");
  const totalPayroll = payrollRecords.reduce((a, p) => a + Number(p.net_salary), 0);

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard title="Total Employees" value={employees.length} icon={Users} color="primary" delay={0} />
        <StatCard title="Awaiting HR Approval" value={pendingForHR.length} subtitle="Leave requests" icon={CalendarDays} color="warning" delay={0.05} />
        <StatCard title="Payroll Total" value={`$${totalPayroll.toLocaleString()}`} icon={DollarSign} color="success" delay={0.1} />
        <StatCard title="Assets Tracked" value={assets.length} icon={Package} color="info" delay={0.15} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="stat-card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold">Awaiting HR Approval</h3>
            <Link to="/leave" className="text-xs text-primary hover:underline">View All</Link>
          </div>
          <div className="space-y-3">
            {pendingForHR.map((lr) => (
              <div key={lr.id} className="p-3 rounded-lg bg-muted/50 space-y-2">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-sm">{lr.employees?.name || "—"}</p>
                    <p className="text-xs text-muted-foreground capitalize">
                      {lr.type === "wfh" ? "WFH" : lr.type} · {lr.total_days || 0} day(s) · {lr.start_date}
                    </p>
                  </div>
                  <StatusBadge status={lr.workflow_stage || lr.status} variant="leave" />
                </div>
                <ApprovalChain steps={lr.approval_steps || []} />
              </div>
            ))}
            {pendingForHR.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-4">No pending requests</p>
            )}
          </div>
        </div>
        <div className="stat-card">
          <h3 className="font-semibold mb-4">Employee Status</h3>
          <div className="space-y-3">
            <div className="flex justify-between items-center p-3 rounded-lg bg-muted/50">
              <span className="text-sm font-medium">Active</span>
              <span className="badge-success">{employees.filter(e => e.status === "active").length}</span>
            </div>
            <div className="flex justify-between items-center p-3 rounded-lg bg-muted/50">
              <span className="text-sm font-medium">Inactive</span>
              <span className="badge-destructive">{employees.filter(e => e.status === "inactive").length}</span>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
