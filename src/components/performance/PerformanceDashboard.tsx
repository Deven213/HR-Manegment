import { useQuery } from "@tanstack/react-query";
import { reviewService, type DashboardStats } from "@/services/performanceReviewService";
import { useAuth } from "@/contexts/AuthContext";
import { isHROrAdmin } from "@/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import LoadingSpinner from "@/components/shared/LoadingSpinner";
import { Users, Clock, CheckCircle, TrendingUp, BarChart3, AlertCircle } from "lucide-react";
import { motion } from "framer-motion";

function getScoreColor(score: number): string {
  if (score >= 80) return "text-success";
  if (score >= 60) return "text-warning";
  if (score >= 40) return "text-orange-500";
  return "text-destructive";
}

function getProgressBarColor(score: number): string {
  if (score >= 80) return "bg-success";
  if (score >= 60) return "bg-warning";
  if (score >= 40) return "bg-orange-500";
  return "bg-destructive";
}

export function PerformanceDashboard({ cycleId }: { cycleId?: string }) {
  const { user } = useAuth();
  const isAdmin = isHROrAdmin(user?.role);
  const isManager = user?.role === "manager";

  const { data: stats, isLoading } = useQuery({
    queryKey: ["review-dashboard", cycleId],
    queryFn: () => reviewService.getDashboardStats(cycleId),
  });

  if (isLoading) return <LoadingSpinner />;
  if (!stats) return null;

  const scoreDistribution = stats.score_distribution || [];

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <StatCard icon={Users} label="Total Reviews" value={stats.total} color="primary" />
        <StatCard icon={AlertCircle} label="Pending Self" value={stats.pending_self} color="warning" />
        <StatCard icon={Clock} label="Pending Manager" value={stats.pending_manager} color="info" />
        {(isAdmin) && <StatCard icon={Clock} label="Pending HR" value={stats.pending_hr} color="accent" />}
        <StatCard icon={CheckCircle} label="Finalized" value={stats.finalized} color="success" />
        <StatCard icon={TrendingUp} label="Avg Score" value={`${stats.avg_score}%`} color="primary" scoreValue={stats.avg_score} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Score Distribution Chart */}
        {(isAdmin || isManager) && scoreDistribution.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-sm flex items-center gap-2">
                <BarChart3 className="w-4 h-4" /> Score Distribution
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-end gap-2 h-40">
                {scoreDistribution.map((bucket) => {
                  const maxCount = Math.max(...scoreDistribution.map(b => b.count), 1);
                  const height = bucket.count > 0 ? Math.max(10, (bucket.count / maxCount) * 100) : 4;
                  const colors: Record<string, string> = {
                    "0-20": "bg-destructive",
                    "21-40": "bg-orange-500",
                    "41-60": "bg-warning",
                    "61-80": "bg-primary",
                    "81-100": "bg-success",
                  };
                  return (
                    <div key={bucket.range} className="flex-1 flex flex-col items-center gap-1">
                      <span className="text-xs font-medium">{bucket.count}</span>
                      <motion.div
                        initial={{ height: 0 }}
                        animate={{ height: `${height}%` }}
                        transition={{ duration: 0.6, ease: "easeOut" }}
                        className={`w-full rounded-t-md ${colors[bucket.range] || "bg-primary"}`}
                      />
                      <span className="text-[10px] text-muted-foreground">{bucket.range}%</span>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Department Performance */}
        {(isAdmin || isManager) && stats.dept_stats.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-sm flex items-center gap-2">
                <BarChart3 className="w-4 h-4" /> Department Performance
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {stats.dept_stats
                  .sort((a, b) => b.avg_score - a.avg_score)
                  .map((dept) => (
                    <div key={dept.name}>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-medium">{dept.name}</span>
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="text-xs">{dept.count} reviews</Badge>
                          <span className={`text-sm font-bold ${getScoreColor(dept.avg_score)}`}>
                            {dept.avg_score}%
                          </span>
                        </div>
                      </div>
                      <div className="h-2 w-full bg-secondary rounded-full overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${dept.avg_score}%` }}
                          transition={{ duration: 0.8, ease: "easeOut" }}
                          className={`h-full rounded-full ${getProgressBarColor(dept.avg_score)}`}
                        />
                      </div>
                    </div>
                  ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Status Breakdown Pie-like visual */}
      {(isAdmin || isManager) && stats.total > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Review Status Breakdown</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex gap-4 flex-wrap">
              {[
                { label: "Pending Self", count: stats.pending_self, color: "bg-warning" },
                { label: "Pending Manager", count: stats.pending_manager, color: "bg-info" },
                { label: "Pending HR", count: stats.pending_hr, color: "bg-accent" },
                { label: "Finalized", count: stats.finalized, color: "bg-success" },
              ].map(item => (
                <div key={item.label} className="flex items-center gap-2">
                  <div className={`w-3 h-3 rounded-full ${item.color}`} />
                  <span className="text-sm">{item.label}: <strong>{item.count}</strong></span>
                  <span className="text-xs text-muted-foreground">({stats.total > 0 ? Math.round((item.count / stats.total) * 100) : 0}%)</span>
                </div>
              ))}
            </div>
            <div className="mt-3 h-4 w-full bg-secondary rounded-full overflow-hidden flex">
              {[
                { count: stats.pending_self, color: "bg-warning" },
                { count: stats.pending_manager, color: "bg-info" },
                { count: stats.pending_hr, color: "bg-accent" },
                { count: stats.finalized, color: "bg-success" },
              ].map((item, i) => (
                <motion.div
                  key={i}
                  initial={{ width: 0 }}
                  animate={{ width: `${(item.count / stats.total) * 100}%` }}
                  transition={{ duration: 0.6, delay: i * 0.1 }}
                  className={`h-full ${item.color}`}
                />
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function StatCard({ icon: Icon, label, value, color, scoreValue }: {
  icon: any;
  label: string;
  value: string | number;
  color: string;
  scoreValue?: number;
}) {
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
      <Card>
        <CardContent className="p-4 flex items-center gap-3">
          <div className={`w-10 h-10 rounded-lg bg-${color}/10 flex items-center justify-center`}>
            <Icon className={`w-5 h-5 text-${color}`} />
          </div>
          <div>
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className={`text-xl font-bold ${scoreValue != null ? getScoreColor(scoreValue) : ""}`}>{value}</p>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
