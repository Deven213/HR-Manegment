import { useState } from "react";
import { useJobOpenings, useCreateJobOpening, useUpdateJobOpening, useDeleteJobOpening } from "@/hooks/useRecruitment";
import { useDepartments } from "@/hooks/useSupabaseQuery";
import DataTable, { type Column } from "@/components/shared/DataTable";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Edit, Trash2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import InterviewQuestionsDialog from "./InterviewQuestionsDialog";

interface Props { isHRAdmin: boolean; }

export default function JobOpeningsTab({ isHRAdmin }: Props) {
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState("");
  const params: Record<string, string> = { page: String(page), page_size: "20" };
  if (statusFilter && statusFilter !== "all") params.status = statusFilter;

  const { data: result, isLoading } = useJobOpenings(params);
  const { data: departments } = useDepartments();
  const createJob = useCreateJobOpening();
  const updateJob = useUpdateJobOpening();
  const deleteJob = useDeleteJobOpening();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editJob, setEditJob] = useState<any>(null);
  const [questionsJobId, setQuestionsJobId] = useState<string | null>(null);
  const [form, setForm] = useState({
    title: "", department_id: "", description: "", requirements: "",
    skills: "", experience_min: "0", experience_max: "", positions: "1",
    location: "", employment_type: "Full-time",
  });

  const openCreate = () => {
    setEditJob(null);
    setForm({ title: "", department_id: "", description: "", requirements: "", skills: "", experience_min: "0", experience_max: "", positions: "1", location: "", employment_type: "Full-time" });
    setDialogOpen(true);
  };

  const openEdit = (job: any) => {
    setEditJob(job);
    setForm({
      title: job.title, department_id: job.department_id || "", description: job.description || "",
      requirements: job.requirements || "", skills: (job.skills || []).join(", "),
      experience_min: String(job.experience_min || 0), experience_max: String(job.experience_max || ""),
      positions: String(job.positions), location: job.location || "", employment_type: job.employment_type || "Full-time",
    });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!form.title) { toast.error("Title is required"); return; }
    const body = {
      title: form.title,
      department_id: form.department_id || null,
      description: form.description || null,
      requirements: form.requirements || null,
      skills: form.skills ? form.skills.split(",").map(s => s.trim()).filter(Boolean) : [],
      experience_min: parseInt(form.experience_min) || 0,
      experience_max: form.experience_max ? parseInt(form.experience_max) : null,
      positions: parseInt(form.positions) || 1,
      location: form.location || null,
      employment_type: form.employment_type,
    };
    try {
      if (editJob) {
        await updateJob.mutateAsync({ id: editJob.id, body });
        toast.success("Job opening updated");
      } else {
        await createJob.mutateAsync(body);
        toast.success("Job opening created");
      }
      setDialogOpen(false);
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteJob.mutateAsync(id);
      toast.success("Job opening deleted");
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const statusBadge = (status: string) => {
    const map: Record<string, string> = { open: "badge-success", in_progress: "badge-warning", closed: "badge-destructive" };
    const labels: Record<string, string> = { open: "Open", in_progress: "In Progress", closed: "Closed" };
    return <span className={map[status] || "badge-info"}>{labels[status] || status}</span>;
  };

  const columns: Column<any>[] = [
    { key: "title", header: "Title", render: (row) => row.title },
    { key: "departments", header: "Department", render: (row) => row.departments?.name || "—" },
    { key: "positions", header: "Positions", render: (row) => `${row.filled_positions || 0}/${row.positions}` },
    { key: "skills", header: "Skills", render: (row) => (row.skills || []).slice(0, 3).join(", ") || "—" },
    { key: "status", header: "Status", render: (row) => statusBadge(row.status) },
    ...(isHRAdmin ? [{
      key: "actions" as const,
      header: "Actions",
      render: (row: any) => (
        <div className="flex gap-1">
          <Button variant="ghost" size="icon" onClick={() => setQuestionsJobId(row.id)} title="AI Questions">
            <Sparkles className="w-4 h-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => openEdit(row)}>
            <Edit className="w-4 h-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => handleDelete(row.id)}>
            <Trash2 className="w-4 h-4 text-destructive" />
          </Button>
        </div>
      ),
    }] : []),
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-40"><SelectValue placeholder="All Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All</SelectItem>
            <SelectItem value="open">Open</SelectItem>
            <SelectItem value="in_progress">In Progress</SelectItem>
            <SelectItem value="closed">Closed</SelectItem>
          </SelectContent>
        </Select>
        {isHRAdmin && (
          <Button onClick={openCreate}><Plus className="w-4 h-4 mr-2" />Add Job Opening</Button>
        )}
      </div>

      <DataTable
        columns={columns}
        data={result?.data || []}
        keyExtractor={(item: any) => item.id}
        emptyMessage="No job openings found"
        pagination={{
          page,
          pageSize: 20,
          total: result?.total || 0,
          onPageChange: setPage,
        }}
      />

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editJob ? "Edit Job Opening" : "Create Job Opening"}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Title *</Label>
                <Input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
              </div>
              <div>
                <Label>Department</Label>
                <Select value={form.department_id} onValueChange={v => setForm(f => ({ ...f, department_id: v }))}>
                  <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                  <SelectContent>
                    {(departments || []).map((d: any) => (
                      <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label>Description</Label>
              <Textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={3} />
            </div>
            <div>
              <Label>Requirements</Label>
              <Textarea value={form.requirements} onChange={e => setForm(f => ({ ...f, requirements: e.target.value }))} rows={2} />
            </div>
            <div>
              <Label>Skills (comma-separated)</Label>
              <Input value={form.skills} onChange={e => setForm(f => ({ ...f, skills: e.target.value }))} placeholder="React, TypeScript, Node.js" />
            </div>
            <div className="grid grid-cols-4 gap-4">
              <div>
                <Label>Min Exp</Label>
                <Input type="number" value={form.experience_min} onChange={e => setForm(f => ({ ...f, experience_min: e.target.value }))} />
              </div>
              <div>
                <Label>Max Exp</Label>
                <Input type="number" value={form.experience_max} onChange={e => setForm(f => ({ ...f, experience_max: e.target.value }))} />
              </div>
              <div>
                <Label>Positions</Label>
                <Input type="number" value={form.positions} onChange={e => setForm(f => ({ ...f, positions: e.target.value }))} />
              </div>
              <div>
                <Label>Type</Label>
                <Select value={form.employment_type} onValueChange={v => setForm(f => ({ ...f, employment_type: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Full-time">Full-time</SelectItem>
                    <SelectItem value="Part-time">Part-time</SelectItem>
                    <SelectItem value="Contract">Contract</SelectItem>
                    <SelectItem value="Internship">Internship</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label>Location</Label>
              <Input value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={createJob.isPending || updateJob.isPending}>
              {editJob ? "Update" : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {questionsJobId && (
        <InterviewQuestionsDialog jobId={questionsJobId} onClose={() => setQuestionsJobId(null)} />
      )}
    </div>
  );
}
