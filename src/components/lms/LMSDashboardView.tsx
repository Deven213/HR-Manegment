import { useLMSDashboard } from "@/hooks/useLMS";
import StatCard from "@/components/shared/StatCard";
import { BookOpen, Users, Award, TrendingUp, AlertTriangle, GraduationCap } from "lucide-react";
import { StatCardsSkeleton } from "@/components/shared/skeletons";

export default function LMSDashboardView() {
  const { data, isLoading } = useLMSDashboard();

  if (isLoading) return <StatCardsSkeleton count={6} />;

  const stats = data || {
    total_courses: 0, total_assignments: 0, completed_assignments: 0,
    completion_rate: 0, active_learners: 0, total_certificates: 0, overdue_assignments: 0,
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
      <StatCard title="Total Courses" value={stats.total_courses} icon={BookOpen} color="primary" />
      <StatCard title="Active Learners" value={stats.active_learners} icon={Users} color="info" />
      <StatCard title="Completion Rate" value={`${stats.completion_rate}%`} icon={TrendingUp} color="success" />
      <StatCard title="Certificates Issued" value={stats.total_certificates} icon={Award} color="accent" />
      <StatCard title="Total Assignments" value={stats.total_assignments} icon={GraduationCap} color="primary" />
      <StatCard title="Completed" value={stats.completed_assignments} icon={TrendingUp} color="success" />
      <StatCard title="Overdue" value={stats.overdue_assignments} icon={AlertTriangle} color="warning" />
    </div>
  );
}
