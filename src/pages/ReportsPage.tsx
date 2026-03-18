import { useMemo } from "react";
import PageHeader from "@/components/shared/PageHeader";
import { ErrorBoundary } from "@/components/shared/ErrorBoundary";
import { useEmployees, useLeaveRequests, usePayrollRecords, useProjects } from "@/hooks/useSupabaseQuery";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import type { Employee } from "@/types";

const COLORS = ["hsl(215 90% 50%)", "hsl(168 76% 42%)", "hsl(38 92% 50%)", "hsl(280 65% 60%)", "hsl(0 84% 60%)"];

function getDepartmentData(employees: Employee[]) {
  const counts = employees.reduce<Record<string, number>>((acc, e) => {
    const dept = e.departments?.name || "Unknown";
    acc[dept] = (acc[dept] || 0) + 1;
    return acc;
  }, {});
  return Object.entries(counts).map(([name, count]) => ({ name, count }));
}

export default function ReportsPage() {
  const { data: employees = [] } = useEmployees();
  const { data: leaveRequests = [] } = useLeaveRequests();
  const { data: payrollRecords = [] } = usePayrollRecords();
  const { data: projects = [] } = useProjects();

  const deptData = useMemo(() => getDepartmentData(employees), [employees]);

  const leaveByType = useMemo(() =>
    ["casual", "sick", "paid", "wfh"].map(type => ({
      name: type === "wfh" ? "WFH" : type.charAt(0).toUpperCase() + type.slice(1),
      value: leaveRequests.filter(l => l.type === type).length,
    })).filter(d => d.value > 0),
    [leaveRequests]
  );

  const totalPayroll = useMemo(() =>
    payrollRecords.reduce((a, p) => a + Number(p.net_salary), 0),
    [payrollRecords]
  );

  const metrics = useMemo(() => [
    { label: "Total Employees", value: employees.length },
    { label: "Active Projects", value: projects.filter(p => p.status === "active").length },
    { label: "Pending Leaves", value: leaveRequests.filter(l => l.status === "pending").length },
    { label: "Total Payroll", value: `$${totalPayroll.toLocaleString()}` },
    { label: "Avg. Salary", value: payrollRecords.length ? `$${Math.round(totalPayroll / payrollRecords.length).toLocaleString()}` : "$0" },
  ], [employees, projects, leaveRequests, totalPayroll, payrollRecords]);

  return (
    <ErrorBoundary>
      <PageHeader title="Reports & Analytics" subtitle="Insights and data visualization" />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <div className="stat-card">
          <h3 className="font-semibold mb-4">Employees by Department</h3>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={deptData}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
              <YAxis tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
              <Tooltip contentStyle={{ borderRadius: "0.75rem", border: "1px solid hsl(var(--border))" }} />
              <Bar dataKey="count" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="stat-card">
          <h3 className="font-semibold mb-4">Leave Distribution</h3>
          {leaveByType.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie data={leaveByType} cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={3} dataKey="value" label={({ name, value }) => `${name}: ${value}`}>
                  {COLORS.slice(0, leaveByType.length).map((color, i) => <Cell key={i} fill={color} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-[280px] text-muted-foreground">No leave data</div>
          )}
        </div>

        <div className="stat-card col-span-full lg:col-span-2">
          <h3 className="font-semibold mb-4">Key Metrics</h3>
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            {metrics.map((m) => (
              <div key={m.label} className="flex flex-col items-center p-4 rounded-lg bg-muted/50">
                <span className="text-xs text-muted-foreground mb-1">{m.label}</span>
                <span className="text-xl font-bold">{m.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </ErrorBoundary>
  );
}
