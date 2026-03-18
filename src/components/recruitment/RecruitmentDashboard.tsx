import StatCard from "@/components/shared/StatCard";
import { useRecruitmentDashboard } from "@/hooks/useRecruitment";
import { Briefcase, Users, UserCheck, Calendar, Award, XCircle } from "lucide-react";
import LoadingSpinner from "@/components/shared/LoadingSpinner";

export default function RecruitmentDashboard() {
  const { data: stats, isLoading } = useRecruitmentDashboard();

  if (isLoading) return <LoadingSpinner size="lg" />;
  if (!stats) return null;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Open Positions" value={stats.totalOpenings} icon={Briefcase} color="primary" />
        <StatCard title="Total Applicants" value={stats.totalApplications} icon={Users} color="info" />
        <StatCard title="Shortlisted" value={stats.shortlisted} icon={UserCheck} color="warning" />
        <StatCard title="Interviews Scheduled" value={stats.interviewScheduled} icon={Calendar} color="accent" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Candidates" value={stats.totalCandidates} icon={Users} color="info" />
        <StatCard title="Selected" value={stats.selected} icon={Award} color="success" />
        <StatCard title="Hired" value={stats.hired} icon={UserCheck} color="success" />
        <StatCard title="Rejected" value={stats.rejected} icon={XCircle} color="destructive" />
      </div>
    </div>
  );
}
