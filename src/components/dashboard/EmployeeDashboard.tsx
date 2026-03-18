import { useAuth } from "@/contexts/AuthContext";
import StatCard from "@/components/shared/StatCard";
import StatusBadge from "@/components/shared/StatusBadge";
import { FolderKanban, CheckCircle, DollarSign, CalendarDays, TrendingUp } from "lucide-react";
import { useTasks, usePayrollRecords, useCurrentEmployee, useLeaveRequests } from "@/hooks/useSupabaseQuery";
import { ApprovalChain } from "@/components/leave/WorkflowComponents";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { performanceService } from "@/services/performanceService";
import { Progress } from "@/components/ui/progress";

export default function EmployeeDashboard() {
  const { user } = useAuth();
  const { data: currentEmployee } = useCurrentEmployee();
  const { data: tasks = [] } = useTasks();
  const { data: payrollRecords = [] } = usePayrollRecords();
  const { data: leaveRequests = [] } = useLeaveRequests();
  const { data: perfData = [] } = useQuery({
    queryKey: ["performance", new Date().getFullYear()],
    queryFn: () => performanceService.getDashboard(new Date().getFullYear()),
  });
  const myPerf = perfData[0];
  const myTasks = currentEmployee ? tasks.filter(t => t.assigned_to === currentEmployee.id) : [];
  const myPayroll = currentEmployee ? payrollRecords.filter(p => p.employee_id === currentEmployee.id) : [];
  const latestPay = myPayroll[0];

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
        <StatCard title="Leave Balance" value={`${currentEmployee?.leave_balance ?? 0} days`} icon={CalendarDays} color="primary" delay={0} />
        <StatCard title="Active Tasks" value={myTasks.filter(t => t.status !== "done").length} icon={FolderKanban} color="accent" delay={0.05} />
        <StatCard title="Completed Tasks" value={myTasks.filter(t => t.status === "done").length} icon={CheckCircle} color="success" delay={0.1} />
        <StatCard title="Latest Salary" value={latestPay ? `$${Number(latestPay.net_salary).toLocaleString()}` : "—"} icon={DollarSign} color="primary" delay={0.15} />
        <StatCard title="Leave Requests" value={leaveRequests.length} icon={CalendarDays} color="info" delay={0.2} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="stat-card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold">My Leave Requests</h3>
            <Link to="/leave" className="text-xs text-primary hover:underline">View All</Link>
          </div>
          <div className="space-y-3">
            {leaveRequests.slice(0, 4).map((lr) => (
              <div key={lr.id} className="p-3 rounded-lg bg-muted/50 space-y-2">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium capitalize">{lr.type === "wfh" ? "WFH" : lr.type}</p>
                    <p className="text-xs text-muted-foreground">{lr.start_date} – {lr.end_date} · {lr.total_days || 0} day(s)</p>
                  </div>
                  <StatusBadge status={lr.workflow_stage || lr.status} variant="leave" />
                </div>
                <ApprovalChain steps={lr.approval_steps || []} />
              </div>
            ))}
            {leaveRequests.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No leave requests</p>}
          </div>
        </div>
        <div className="stat-card">
          <h3 className="font-semibold mb-4">My Tasks</h3>
          <div className="space-y-3">
            {myTasks.slice(0, 4).map((task) => (
              <div key={task.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                <div>
                  <p className="font-medium text-sm">{task.title}</p>
                  <p className="text-xs text-muted-foreground">Due: {task.due_date || "No date"}</p>
                </div>
                <StatusBadge status={task.status} variant="task" />
              </div>
            ))}
            {myTasks.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No tasks assigned</p>}
          </div>
        </div>

        {/* My Performance Widget */}
        <div className="stat-card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold">My Performance</h3>
            <Link to="/performance" className="text-xs text-primary hover:underline">View Details</Link>
          </div>
          {myPerf ? (
            <div className="space-y-4">
              <div className="text-center">
                <p className={`text-4xl font-bold ${myPerf.overallScore >= 80 ? "text-success" : myPerf.overallScore >= 60 ? "text-warning" : "text-destructive"}`}>
                  {myPerf.overallScore}%
                </p>
                <p className="text-xs text-muted-foreground mt-1">Overall Score</p>
              </div>
              {[
                { label: "Goals", value: myPerf.goalProgress },
                { label: "Tasks", value: myPerf.taskRate },
                { label: "Attendance", value: myPerf.attendanceRate },
              ].map((item) => (
                <div key={item.label}>
                  <div className="flex justify-between text-xs text-muted-foreground mb-1">
                    <span>{item.label}</span>
                    <span>{item.value}%</span>
                  </div>
                  <Progress value={item.value} className="h-2" />
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-4">No performance data yet</p>
          )}
        </div>
      </div>
    </>
  );
}
