import { useAuth } from "@/contexts/AuthContext";
import PageHeader from "@/components/shared/PageHeader";
import { DashboardSkeleton } from "@/components/shared/skeletons";
import { ErrorBoundary } from "@/components/shared/ErrorBoundary";
import SuperAdminDashboard from "@/components/dashboard/SuperAdminDashboard";
import HRDashboard from "@/components/dashboard/HRDashboard";
import ManagerDashboard from "@/components/dashboard/ManagerDashboard";
import EmployeeDashboard from "@/components/dashboard/EmployeeDashboard";
import DirectorDashboard from "@/components/dashboard/DirectorDashboard";

const dashboardTitles: Record<string, { title: string; subtitle: string }> = {
  super_admin: { title: "Dashboard", subtitle: "System overview and analytics" },
  hr: { title: "HR Dashboard", subtitle: "Human resources overview" },
  manager: { title: "Team Dashboard", subtitle: "Your team overview" },
  employee: { title: "My Dashboard", subtitle: "Your personal overview" },
  director: { title: "Director Dashboard", subtitle: "Leave approvals and oversight" },
};

export default function DashboardPage() {
  const { user } = useAuth();
  if (!user) return <DashboardSkeleton />;

  const { title, subtitle } = dashboardTitles[user.role] || dashboardTitles.employee;

  return (
    <ErrorBoundary>
      <PageHeader title={title} subtitle={subtitle} />
      {user.role === "super_admin" && <SuperAdminDashboard />}
      {user.role === "hr" && <HRDashboard />}
      {user.role === "manager" && <ManagerDashboard />}
      {user.role === "employee" && <EmployeeDashboard />}
      {user.role === "director" && <DirectorDashboard />}
    </ErrorBoundary>
  );
}
