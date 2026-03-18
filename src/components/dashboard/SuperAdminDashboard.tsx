import StatCard from "@/components/shared/StatCard";
import StatusBadge from "@/components/shared/StatusBadge";
import EmptyState from "@/components/shared/EmptyState";
import { Users, CalendarDays, Package, FolderKanban } from "lucide-react";
import { useEmployees, useLeaveRequests, useProjects } from "@/hooks/useSupabaseQuery";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { ApprovalChain } from "@/components/leave/WorkflowComponents";
import type { Employee, LeaveRequest } from "@/types";
import { Link } from "react-router-dom";

const COLORS = ["hsl(215 90% 50%)", "hsl(168 76% 42%)", "hsl(38 92% 50%)", "hsl(280 65% 60%)", "hsl(0 84% 60%)"];

function getDepartmentData(employees: Employee[]) {
  const counts = employees.reduce<Record<string, number>>((acc, e) => {
    const dept = e.departments?.name || "Unknown";
    acc[dept] = (acc[dept] || 0) + 1;
    return acc;
  }, {});
  return Object.entries(counts).map(([name, count]) => ({ name, count }));
}

interface RecentLeavesTableProps {
  leaveRequests: LeaveRequest[];
}

function RecentLeavesTable({ leaveRequests }: RecentLeavesTableProps) {
  return (
    <div className="stat-card">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold">Recent Leave Requests</h3>
        <Link to="/leave" className="text-xs text-primary hover:underline">View All</Link>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b">
              <th className="text-left py-3 px-4 text-muted-foreground font-medium">Employee</th>
              <th className="text-left py-3 px-4 text-muted-foreground font-medium">Type</th>
              <th className="text-left py-3 px-4 text-muted-foreground font-medium">Days</th>
              <th className="text-left py-3 px-4 text-muted-foreground font-medium">Workflow</th>
              <th className="text-left py-3 px-4 text-muted-foreground font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {leaveRequests.slice(0, 5).map((lr) => (
              <tr key={lr.id} className="border-b last:border-0 hover:bg-muted/50">
                <td className="py-3 px-4 font-medium">{lr.employees?.name || "—"}</td>
                <td className="py-3 px-4 capitalize">{lr.type === "wfh" ? "WFH" : lr.type}</td>
                <td className="py-3 px-4">{lr.total_days || "—"}</td>
                <td className="py-3 px-4"><ApprovalChain steps={lr.approval_steps || []} /></td>
                <td className="py-3 px-4"><StatusBadge status={lr.workflow_stage || lr.status} variant="leave" /></td>
              </tr>
            ))}
            {leaveRequests.length === 0 && (
              <EmptyState asTableRow colSpan={5} title="No leave requests yet" />
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function SuperAdminDashboard() {
  const { data: employees = [] } = useEmployees();
  const { data: projects = [] } = useProjects();
  const { data: leaveRequests = [] } = useLeaveRequests();

  const departmentData = getDepartmentData(employees);
  const projectStatusData = [
    { name: "Active", value: projects.filter(p => p.status === "active").length },
    { name: "Completed", value: projects.filter(p => p.status === "completed").length },
    { name: "On Hold", value: projects.filter(p => p.status === "on_hold").length },
  ];

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard title="Total Employees" value={employees.length} icon={Users} color="primary" trend={{ value: 12, positive: true }} delay={0} />
        <StatCard title="Active Projects" value={projects.filter(p => p.status === "active").length} icon={FolderKanban} color="accent" delay={0.05} />
        <StatCard title="Departments" value={departmentData.length} icon={Package} color="warning" delay={0.1} />
        <StatCard title="Pending Leaves" value={leaveRequests.filter(l => l.status === "pending").length} icon={CalendarDays} color="info" delay={0.15} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <div className="stat-card">
          <h3 className="font-semibold mb-4">Employees by Department</h3>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={departmentData}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
              <YAxis tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
              <Tooltip contentStyle={{ borderRadius: "0.75rem", border: "1px solid hsl(var(--border))" }} />
              <Bar dataKey="count" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="stat-card">
          <h3 className="font-semibold mb-4">Project Status</h3>
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie data={projectStatusData} cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={3} dataKey="value">
                {COLORS.slice(0, 3).map((color, i) => <Cell key={i} fill={color} />)}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
          <div className="flex justify-center gap-6 mt-2">
            {["Active", "Completed", "On Hold"].map((label, i) => (
              <div key={label} className="flex items-center gap-1.5 text-xs">
                <div className="w-2.5 h-2.5 rounded-full" style={{ background: COLORS[i] }} />
                {label}
              </div>
            ))}
          </div>
        </div>
      </div>

      <RecentLeavesTable leaveRequests={leaveRequests} />
    </>
  );
}
