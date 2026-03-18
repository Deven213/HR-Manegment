import { useRecruitmentDashboard } from "@/hooks/useRecruitment";
import LoadingSpinner from "@/components/shared/LoadingSpinner";
import { ArrowRight } from "lucide-react";

const STAGES = [
  { key: "applied", label: "Applied", color: "bg-info" },
  { key: "shortlisted", label: "Shortlisted", color: "bg-warning" },
  { key: "interview_scheduled", label: "Interview", color: "bg-primary" },
  { key: "offer", label: "Offer", color: "bg-accent" },
  { key: "hired", label: "Hired", color: "bg-success" },
  { key: "rejected", label: "Rejected", color: "bg-destructive" },
];

export default function CandidatePipeline() {
  const { data: stats, isLoading } = useRecruitmentDashboard();

  if (isLoading) return <LoadingSpinner size="lg" />;
  if (!stats) return null;

  const pipeline = stats.pipeline || {};
  const maxCount = Math.max(...Object.values(pipeline).map(Number), 1);

  return (
    <div className="space-y-6">
      <h3 className="text-lg font-semibold">Candidate Pipeline</h3>

      {/* Visual Pipeline */}
      <div className="flex items-center gap-2 overflow-x-auto pb-4">
        {STAGES.map((stage, i) => {
          const count = pipeline[stage.key] || 0;
          const widthPct = Math.max(20, (count / maxCount) * 100);
          return (
            <div key={stage.key} className="flex items-center gap-2">
              <div className="flex flex-col items-center min-w-[120px]">
                <div
                  className={`${stage.color} text-primary-foreground rounded-xl px-4 py-6 text-center w-full transition-all`}
                  style={{ minHeight: `${widthPct}px` }}
                >
                  <p className="text-2xl font-bold">{count}</p>
                  <p className="text-xs mt-1 opacity-90">{stage.label}</p>
                </div>
              </div>
              {i < STAGES.length - 1 && (
                <ArrowRight className="w-5 h-5 text-muted-foreground flex-shrink-0" />
              )}
            </div>
          );
        })}
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <div className="stat-card">
          <p className="text-sm text-muted-foreground">Conversion Rate</p>
          <p className="text-2xl font-bold">
            {stats.totalApplications > 0
              ? `${Math.round((stats.hired / stats.totalApplications) * 100)}%`
              : "0%"}
          </p>
          <p className="text-xs text-muted-foreground">Applications to Hire</p>
        </div>
        <div className="stat-card">
          <p className="text-sm text-muted-foreground">Shortlist Rate</p>
          <p className="text-2xl font-bold">
            {stats.totalApplications > 0
              ? `${Math.round((stats.shortlisted / stats.totalApplications) * 100)}%`
              : "0%"}
          </p>
          <p className="text-xs text-muted-foreground">Applications to Shortlist</p>
        </div>
        <div className="stat-card">
          <p className="text-sm text-muted-foreground">Open Positions</p>
          <p className="text-2xl font-bold">{stats.totalOpenings}</p>
          <p className="text-xs text-muted-foreground">Currently hiring</p>
        </div>
      </div>
    </div>
  );
}
