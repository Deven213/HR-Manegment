import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import DataTable, { Column } from "@/components/shared/DataTable";
import { useReferralRewards, useUpdateReward } from "@/hooks/useReferrals";
import { useAuth } from "@/contexts/AuthContext";
import { isHROrAdmin } from "@/types";
import { toast } from "sonner";
import LoadingSpinner from "@/components/shared/LoadingSpinner";
import { CheckCircle, DollarSign } from "lucide-react";

const REWARD_STATUS: Record<string, { label: string; class: string }> = {
  pending: { label: "Pending", class: "bg-warning text-warning-foreground" },
  approved: { label: "Approved", class: "bg-info text-info-foreground" },
  paid: { label: "Paid", class: "bg-success text-success-foreground" },
};

export default function ReferralRewardsTab() {
  const { user } = useAuth();
  const hrAdmin = isHROrAdmin(user?.role);
  const { data, isLoading } = useReferralRewards();
  const updateReward = useUpdateReward();

  const rewards = data?.data || [];

  const handleAction = async (id: string, status: string) => {
    try {
      await updateReward.mutateAsync({ id, body: { status } });
      toast.success(`Reward ${status}`);
    } catch (error: any) {
      toast.error(error.message);
    }
  };

  const columns: Column<any>[] = [
    { key: "employee", header: "Employee", render: (r) => r.employees?.name || "—" },
    { key: "candidate", header: "Referred Candidate", render: (r) => r.referrals?.candidate_name || "—" },
    { key: "position", header: "Position", render: (r) => r.referrals?.job_openings?.title || "—" },
    { key: "amount", header: "Amount", render: (r) => `₹${Number(r.amount).toLocaleString()}` },
    { key: "status", header: "Status", render: (r) => {
      const s = REWARD_STATUS[r.status] || { label: r.status, class: "bg-muted" };
      return <Badge className={s.class}>{s.label}</Badge>;
    }},
    ...(hrAdmin ? [{
      key: "actions" as const,
      header: "Actions",
      render: (r: any) => (
        <div className="flex gap-1">
          {r.status === "pending" && (
            <Button size="sm" variant="outline" onClick={() => handleAction(r.id, "approved")}>
              <CheckCircle className="w-3.5 h-3.5 mr-1" /> Approve
            </Button>
          )}
          {r.status === "approved" && (
            <Button size="sm" variant="outline" onClick={() => handleAction(r.id, "paid")}>
              <DollarSign className="w-3.5 h-3.5 mr-1" /> Mark Paid
            </Button>
          )}
        </div>
      ),
    }] : []),
  ];

  if (isLoading) return <LoadingSpinner size="lg" />;

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">{rewards.length} reward(s)</p>
      <DataTable data={rewards} columns={columns} keyExtractor={(r) => r.id} />
    </div>
  );
}
