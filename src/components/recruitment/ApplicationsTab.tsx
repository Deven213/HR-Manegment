import { useState } from "react";
import { useApplications, useUpdateApplication, useCreateApplication, useJobOpenings, useCandidates } from "@/hooks/useRecruitment";
import DataTable, { type Column } from "@/components/shared/DataTable";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Plus } from "lucide-react";
import { toast } from "sonner";

const APPLICATION_STATUSES = [
  { value: "applied", label: "Applied", badge: "badge-info" },
  { value: "shortlisted", label: "Shortlisted", badge: "badge-warning" },
  { value: "interview_scheduled", label: "Interview Scheduled", badge: "badge-primary" },
  { value: "selected", label: "Selected", badge: "badge-success" },
  { value: "offer", label: "Offer", badge: "badge-success" },
  { value: "hired", label: "Hired", badge: "badge-success" },
  { value: "rejected", label: "Rejected", badge: "badge-destructive" },
];

interface Props { isHRAdmin: boolean; }

export default function ApplicationsTab({ isHRAdmin }: Props) {
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState("");
  const params: Record<string, string> = { page: String(page), page_size: "20" };
  if (statusFilter && statusFilter !== "all") params.status = statusFilter;

  const { data: result, isLoading } = useApplications(params);
  const updateApp = useUpdateApplication();
  const createApp = useCreateApplication();
  const { data: jobsData } = useJobOpenings({ page: "1", page_size: "100" });
  const { data: candidatesData } = useCandidates({ page: "1", page_size: "100" });

  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [newApp, setNewApp] = useState({ job_opening_id: "", candidate_id: "" });

  const handleStatusChange = async (id: string, status: string) => {
    try {
      await updateApp.mutateAsync({ id, body: { status } });
      toast.success(`Status updated to ${status}`);
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const handleCreate = async () => {
    if (!newApp.job_opening_id || !newApp.candidate_id) { toast.error("Select both job and candidate"); return; }
    try {
      await createApp.mutateAsync(newApp);
      toast.success("Application created");
      setCreateDialogOpen(false);
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const statusBadge = (status: string) => {
    const s = APPLICATION_STATUSES.find(a => a.value === status);
    return <span className={s?.badge || "badge-info"}>{s?.label || status}</span>;
  };

  const columns: Column<any>[] = [
    { key: "candidates", header: "Candidate", render: (row) => row.candidates?.name || "—" },
    { key: "job_openings", header: "Job", render: (row) => row.job_openings?.title || "—" },
    { key: "match_score", header: "Match %", render: (row) => (
      <div className="flex items-center gap-2">
        <div className="w-16 h-2 rounded-full bg-muted overflow-hidden">
          <div className="h-full rounded-full bg-primary" style={{ width: `${row.match_score || 0}%` }} />
        </div>
        <span className="text-xs text-muted-foreground">{row.match_score || 0}%</span>
      </div>
    )},
    { key: "status", header: "Status", render: (row) => statusBadge(row.status) },
    { key: "applied_at", header: "Applied", render: (row) => new Date(row.applied_at).toLocaleDateString() },
    ...(isHRAdmin ? [{
      key: "actions" as const,
      header: "Actions",
      render: (row: any) => (
        <Select value={row.status} onValueChange={(v) => handleStatusChange(row.id, v)}>
          <SelectTrigger className="w-40 h-8"><SelectValue /></SelectTrigger>
          <SelectContent>
            {APPLICATION_STATUSES.map(s => (
              <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      ),
    }] : []),
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <Select value={statusFilter} onValueChange={v => { setStatusFilter(v === "all" ? "" : v); setPage(1); }}>
          <SelectTrigger className="w-48"><SelectValue placeholder="All Statuses" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            {APPLICATION_STATUSES.map(s => (
              <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        {isHRAdmin && (
          <Button onClick={() => setCreateDialogOpen(true)}>
            <Plus className="w-4 h-4 mr-2" />Add Application
          </Button>
        )}
      </div>

      <DataTable
        columns={columns}
        data={result?.data || []}
        keyExtractor={(item: any) => item.id}
        emptyMessage="No applications found"
        pagination={{
          page,
          pageSize: 20,
          total: result?.total || 0,
          onPageChange: setPage,
        }}
      />

      <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Create Application</DialogTitle></DialogHeader>
          <div className="grid gap-4">
            <div>
              <Label>Job Opening *</Label>
              <Select value={newApp.job_opening_id} onValueChange={v => setNewApp(a => ({ ...a, job_opening_id: v }))}>
                <SelectTrigger><SelectValue placeholder="Select job" /></SelectTrigger>
                <SelectContent>
                  {(jobsData?.data || []).map((j: any) => (
                    <SelectItem key={j.id} value={j.id}>{j.title}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Candidate *</Label>
              <Select value={newApp.candidate_id} onValueChange={v => setNewApp(a => ({ ...a, candidate_id: v }))}>
                <SelectTrigger><SelectValue placeholder="Select candidate" /></SelectTrigger>
                <SelectContent>
                  {(candidatesData?.data || []).map((c: any) => (
                    <SelectItem key={c.id} value={c.id}>{c.name} ({c.email})</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleCreate} disabled={createApp.isPending}>Create</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
