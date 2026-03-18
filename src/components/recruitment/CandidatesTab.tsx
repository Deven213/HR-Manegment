import { useState } from "react";
import { useCandidates, useCreateCandidate } from "@/hooks/useRecruitment";
import DataTable, { type Column } from "@/components/shared/DataTable";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Upload } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

interface Props { isHRAdmin: boolean; }

export default function CandidatesTab({ isHRAdmin }: Props) {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const params: Record<string, string> = { page: String(page), page_size: "20" };
  if (search) params.search = search;

  const { data: result, isLoading } = useCandidates(params);
  const createCandidate = useCreateCandidate();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState({
    name: "", email: "", phone: "", skills: "",
    experience_years: "0", current_company: "", candidate_role: "", source: "direct",
  });
  const [resumeFile, setResumeFile] = useState<File | null>(null);

  const handleCreate = async () => {
    if (!form.name || !form.email) { toast.error("Name and email required"); return; }
    try {
      const body: any = {
        name: form.name, email: form.email, phone: form.phone || null,
        skills: form.skills ? form.skills.split(",").map(s => s.trim()).filter(Boolean) : [],
        experience_years: parseFloat(form.experience_years) || 0,
        current_company: form.current_company || null,
        candidate_role: form.candidate_role || null,
        source: form.source,
      };

      if (resumeFile) {
        const path = `candidates/${Date.now()}_${resumeFile.name}`;
        const { error: uploadErr } = await supabase.storage.from("resumes").upload(path, resumeFile);
        if (!uploadErr) body.resume_path = path;
      }

      await createCandidate.mutateAsync(body);
      toast.success("Candidate added");
      setDialogOpen(false);
      setResumeFile(null);
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const columns: Column<any>[] = [
    { key: "name", header: "Name", render: (row) => row.name },
    { key: "email", header: "Email", render: (row) => row.email },
    { key: "phone", header: "Phone", render: (row) => row.phone || "—" },
    { key: "skills", header: "Skills", render: (row) => (row.skills || []).slice(0, 3).join(", ") || "—" },
    { key: "experience_years", header: "Experience", render: (row) => `${row.experience_years || 0} yrs` },
    { key: "candidate_role", header: "Current Role", render: (row) => row.candidate_role || "—" },
    { key: "source", header: "Source", render: (row) => <span className="badge-info">{row.source}</span> },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <Input
          placeholder="Search candidates..."
          value={search}
          onChange={e => { setSearch(e.target.value); setPage(1); }}
          className="max-w-sm"
        />
        {isHRAdmin && (
          <Button onClick={() => setDialogOpen(true)}><Plus className="w-4 h-4 mr-2" />Add Candidate</Button>
        )}
      </div>

      <DataTable
        columns={columns}
        data={result?.data || []}
        keyExtractor={(item: any) => item.id}
        emptyMessage="No candidates found"
        pagination={{
          page,
          pageSize: 20,
          total: result?.total || 0,
          onPageChange: setPage,
        }}
      />

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Add Candidate</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4">
            <div className="grid grid-cols-2 gap-4">
              <div><Label>Name *</Label><Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} /></div>
              <div><Label>Email *</Label><Input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} /></div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div><Label>Phone</Label><Input value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} /></div>
              <div><Label>Experience (years)</Label><Input type="number" value={form.experience_years} onChange={e => setForm(f => ({ ...f, experience_years: e.target.value }))} /></div>
            </div>
            <div><Label>Skills (comma-separated)</Label><Input value={form.skills} onChange={e => setForm(f => ({ ...f, skills: e.target.value }))} /></div>
            <div className="grid grid-cols-2 gap-4">
              <div><Label>Current Company</Label><Input value={form.current_company} onChange={e => setForm(f => ({ ...f, current_company: e.target.value }))} /></div>
              <div><Label>Current Role</Label><Input value={form.candidate_role} onChange={e => setForm(f => ({ ...f, candidate_role: e.target.value }))} /></div>
            </div>
            <div>
              <Label>Resume</Label>
              <div className="flex items-center gap-2 mt-1">
                <Input type="file" accept=".pdf,.doc,.docx" onChange={e => setResumeFile(e.target.files?.[0] || null)} />
                {resumeFile && <Upload className="w-4 h-4 text-success" />}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleCreate} disabled={createCandidate.isPending}>Add Candidate</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
