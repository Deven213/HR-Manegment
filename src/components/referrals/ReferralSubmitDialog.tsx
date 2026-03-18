import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useCreateReferral } from "@/hooks/useReferrals";
import { useJobOpenings } from "@/hooks/useRecruitment";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { referralService } from "@/services/referralService";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function ReferralSubmitDialog({ open, onOpenChange }: Props) {
  const [form, setForm] = useState({
    candidate_name: "",
    candidate_email: "",
    candidate_phone: "",
    candidate_skills: "",
    candidate_experience_years: "",
    job_opening_id: "",
    notes: "",
  });
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  const { data: jobData } = useJobOpenings({ status: "open" });
  const createReferral = useCreateReferral();

  const jobs = jobData?.data || [];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.candidate_name || !form.candidate_email || !form.job_opening_id) {
      toast.error("Please fill all required fields");
      return;
    }

    setUploading(true);
    try {
      let resumePath: string | null = null;

      if (resumeFile) {
        const { path, bucket } = await referralService.getResumeUploadPath(resumeFile.name);
        const { error: uploadError } = await supabase.storage
          .from(bucket)
          .upload(path, resumeFile);
        if (uploadError) throw uploadError;
        resumePath = path;
      }

      await createReferral.mutateAsync({
        ...form,
        candidate_skills: form.candidate_skills
          ? form.candidate_skills.split(",").map((s) => s.trim()).filter(Boolean)
          : [],
        candidate_experience_years: form.candidate_experience_years
          ? parseFloat(form.candidate_experience_years)
          : 0,
        resume_path: resumePath,
      });

      toast.success("Referral submitted successfully!");
      onOpenChange(false);
      setForm({
        candidate_name: "",
        candidate_email: "",
        candidate_phone: "",
        candidate_skills: "",
        candidate_experience_years: "",
        job_opening_id: "",
        notes: "",
      });
      setResumeFile(null);
    } catch (error: any) {
      toast.error(error.message || "Failed to submit referral");
    } finally {
      setUploading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Refer a Candidate</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Candidate Name *</Label>
              <Input
                value={form.candidate_name}
                onChange={(e) => setForm({ ...form, candidate_name: e.target.value })}
                placeholder="Full name"
                required
              />
            </div>
            <div className="space-y-2">
              <Label>Email *</Label>
              <Input
                type="email"
                value={form.candidate_email}
                onChange={(e) => setForm({ ...form, candidate_email: e.target.value })}
                placeholder="email@example.com"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Phone</Label>
              <Input
                value={form.candidate_phone}
                onChange={(e) => setForm({ ...form, candidate_phone: e.target.value })}
                placeholder="+91..."
              />
            </div>
            <div className="space-y-2">
              <Label>Experience (years)</Label>
              <Input
                type="number"
                min="0"
                step="0.5"
                value={form.candidate_experience_years}
                onChange={(e) => setForm({ ...form, candidate_experience_years: e.target.value })}
                placeholder="e.g. 3"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Job Opening *</Label>
            <Select
              value={form.job_opening_id}
              onValueChange={(v) => setForm({ ...form, job_opening_id: v })}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select a position" />
              </SelectTrigger>
              <SelectContent>
                {jobs.map((job: any) => (
                  <SelectItem key={job.id} value={job.id}>
                    {job.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Skills (comma-separated)</Label>
            <Input
              value={form.candidate_skills}
              onChange={(e) => setForm({ ...form, candidate_skills: e.target.value })}
              placeholder="React, TypeScript, Node.js"
            />
          </div>

          <div className="space-y-2">
            <Label>Resume</Label>
            <Input
              type="file"
              accept=".pdf,.doc,.docx"
              onChange={(e) => setResumeFile(e.target.files?.[0] || null)}
            />
          </div>

          <div className="space-y-2">
            <Label>Notes</Label>
            <Textarea
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Why you recommend this candidate..."
              rows={3}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={uploading || createReferral.isPending}>
              {uploading ? "Uploading..." : createReferral.isPending ? "Submitting..." : "Submit Referral"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
