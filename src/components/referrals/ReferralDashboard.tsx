import StatCard from "@/components/shared/StatCard";
import { useReferralDashboard } from "@/hooks/useReferrals";
import { useAuth } from "@/contexts/AuthContext";
import { isHROrAdmin } from "@/types";
import { Users, UserCheck, Award, TrendingUp, ArrowRight } from "lucide-react";
import LoadingSpinner from "@/components/shared/LoadingSpinner";
import { Badge } from "@/components/ui/badge";

const PIPELINE_STAGES = [
  { key: "referred", label: "Referred", color: "bg-info" },
  { key: "screening", label: "Screening", color: "bg-warning" },
  { key: "interview", label: "Interview", color: "bg-primary" },
  { key: "offer", label: "Offer", color: "bg-accent" },
  { key: "hired", label: "Hired", color: "bg-success" },
  { key: "rejected", label: "Rejected", color: "bg-destructive" },
];

export default function ReferralDashboard() {
  const { user } = useAuth();
  const hrAdmin = isHROrAdmin(user?.role);
  const { data: stats, isLoading } = useReferralDashboard();

  if (isLoading) return <LoadingSpinner size="lg" />;
  if (!stats) return null;

  return (
    <div className="space-y-6">
      {/* Stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Referrals" value={stats.totalReferrals} icon={Users} color="primary" />
        <StatCard title="Successful Hires" value={stats.hiredCount} icon={UserCheck} color="success" />
        <StatCard title="Success Rate" value={`${stats.successRate}%`} icon={TrendingUp} color="info" />
        <StatCard title="Rewards Earned" value={`₹${(stats.totalRewardsPaid || 0).toLocaleString()}`} icon={Award} color="warning" />
      </div>

      {/* Referral Pipeline */}
      <div className="stat-card">
        <h3 className="text-lg font-semibold mb-4">Referral Pipeline</h3>
        <div className="flex items-center gap-2 overflow-x-auto pb-4">
          {PIPELINE_STAGES.map((stage, i) => {
            const count = stats.statusCounts?.[stage.key] || 0;
            return (
              <div key={stage.key} className="flex items-center gap-2">
                <div className="flex flex-col items-center min-w-[100px]">
                  <div className={`${stage.color} text-primary-foreground rounded-xl px-4 py-5 text-center w-full`}>
                    <p className="text-2xl font-bold">{count}</p>
                    <p className="text-xs mt-1 opacity-90">{stage.label}</p>
                  </div>
                </div>
                {i < PIPELINE_STAGES.length - 1 && (
                  <ArrowRight className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Pending rewards */}
      {stats.totalRewardsPending > 0 && (
        <div className="stat-card">
          <h3 className="font-semibold mb-2">Pending Rewards</h3>
          <p className="text-2xl font-bold text-warning">₹{stats.totalRewardsPending.toLocaleString()}</p>
          <p className="text-sm text-muted-foreground">Awaiting approval/payment</p>
        </div>
      )}

      {/* Top referrers (HR only) */}
      {hrAdmin && stats.topReferrers?.length > 0 && (
        <div className="stat-card">
          <h3 className="font-semibold mb-4">Top Referring Employees</h3>
          <div className="space-y-3">
            {stats.topReferrers.map((ref: any, i: number) => (
              <div key={ref.employee_id} className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                <div className="flex items-center gap-3">
                  <Badge variant="secondary" className="w-7 h-7 flex items-center justify-center rounded-full p-0">
                    {i + 1}
                  </Badge>
                  <span className="font-medium text-sm">{ref.name}</span>
                </div>
                <Badge>{ref.referral_count} referral{ref.referral_count > 1 ? "s" : ""}</Badge>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
