import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import DataTable, { Column } from "@/components/shared/DataTable";
import { useReferrals, useUpdateReferral } from "@/hooks/useReferrals";
import { useAuth } from "@/contexts/AuthContext";
import { isHROrAdmin } from "@/types";
import ReferralSubmitDialog from "./ReferralSubmitDialog";
import { Plus, Eye } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import LoadingSpinner from "@/components/shared/LoadingSpinner";

const STATUS_COLORS: Record<string, string> = {
  referred: "bg-info text-info-foreground",
  screening: "bg-warning text-warning-foreground",
  interview: "bg-primary text-primary-foreground",
  offer: "bg-accent text-accent-foreground",
  hired: "bg-success text-success-foreground",
  rejected: "bg-destructive text-destructive-foreground",
};

const STATUS_LABELS: Record<string, string> = {
  referred: "Referred",
  screening: "Screening",
  interview: "Interview",
  offer: "Offer",
  hired: "Hired",
  rejected: "Rejected",
};

export default function ReferralsTab() {
  const { user } = useAuth();
  const hrAdmin = isHROrAdmin(user?.role);
  const [showCreate, setShowCreate] = useState(false);
  const [selectedReferral, setSelectedReferral] = useState<any>(null);
  const { data, isLoading } = useReferrals();
  const updateReferral = useUpdateReferral();

  const referrals = data?.data || [];

  const handleStatusChange = async (id: string, status: string) => {
    try {
      await updateReferral.mutateAsync({ id, body: { status } });
      toast.success(`Status updated to ${STATUS_LABELS[status]}`);
    } catch (error: any) {
      toast.error(error.message);
    }
  };

  const columns: Column<any>[] = [
    { key: "candidate_name", header: "Candidate", render: (r) => (
      <div>
        <p className="font-medium">{r.candidate_name}</p>
        <p className="text-xs text-muted-foreground">{r.candidate_email}</p>
      </div>
    )},
    { key: "job", header: "Position", render: (r) => r.job_openings?.title || "—" },
    { key: "referrer", header: "Referred By", render: (r) => r.employees?.name || "—" },
    { key: "status", header: "Status", render: (r) => (
      <Badge className={STATUS_COLORS[r.status] || "bg-muted"}>
        {STATUS_LABELS[r.status] || r.status}
      </Badge>
    )},
    { key: "date", header: "Date", render: (r) => new Date(r.created_at).toLocaleDateString() },
    { key: "actions", header: "", render: (r) => (
      <Button variant="ghost" size="sm" onClick={() => setSelectedReferral(r)}>
        <Eye className="w-4 h-4" />
      </Button>
    )},
  ];

  if (isLoading) return <LoadingSpinner size="lg" />;

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <p className="text-sm text-muted-foreground">{referrals.length} referral(s)</p>
        <Button onClick={() => setShowCreate(true)}>
          <Plus className="w-4 h-4 mr-2" /> Refer a Candidate
        </Button>
      </div>

      <DataTable data={referrals} columns={columns} keyExtractor={(r) => r.id} />

      <ReferralSubmitDialog open={showCreate} onOpenChange={setShowCreate} />

      {/* Detail dialog */}
      <Dialog open={!!selectedReferral} onOpenChange={() => setSelectedReferral(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Referral Details</DialogTitle>
          </DialogHeader>
          {selectedReferral && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="text-muted-foreground">Candidate</p>
                  <p className="font-medium">{selectedReferral.candidate_name}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Email</p>
                  <p className="font-medium">{selectedReferral.candidate_email}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Phone</p>
                  <p className="font-medium">{selectedReferral.candidate_phone || "—"}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Experience</p>
                  <p className="font-medium">{selectedReferral.candidate_experience_years || 0} years</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Position</p>
                  <p className="font-medium">{selectedReferral.job_openings?.title || "—"}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Referred By</p>
                  <p className="font-medium">{selectedReferral.employees?.name || "—"}</p>
                </div>
                <div className="col-span-2">
                  <p className="text-muted-foreground">Skills</p>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {(selectedReferral.candidate_skills || []).map((s: string, i: number) => (
                      <Badge key={i} variant="secondary" className="text-xs">{s}</Badge>
                    ))}
                    {(!selectedReferral.candidate_skills?.length) && <span className="text-sm">—</span>}
                  </div>
                </div>
                {selectedReferral.notes && (
                  <div className="col-span-2">
                    <p className="text-muted-foreground">Notes</p>
                    <p className="text-sm">{selectedReferral.notes}</p>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">Current Status</p>
                <Badge className={`${STATUS_COLORS[selectedReferral.status]} text-sm`}>
                  {STATUS_LABELS[selectedReferral.status] || selectedReferral.status}
                </Badge>
              </div>

              {hrAdmin && (
                <div className="space-y-2 border-t pt-4">
                  <p className="text-sm font-medium">Update Status</p>
                  <Select
                    value={selectedReferral.status}
                    onValueChange={(v) => {
                      handleStatusChange(selectedReferral.id, v);
                      setSelectedReferral({ ...selectedReferral, status: v });
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(STATUS_LABELS).map(([k, label]) => (
                        <SelectItem key={k} value={k}>{label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
