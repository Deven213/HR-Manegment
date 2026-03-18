import { useState } from "react";
import { useInterviews, useCreateInterview, useUpdateInterview, useApplications } from "@/hooks/useRecruitment";
import { useEmployees } from "@/hooks/useSupabaseQuery";
import DataTable, { type Column } from "@/components/shared/DataTable";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Star, MessageSquare } from "lucide-react";
import { toast } from "sonner";

interface Props { isHRAdmin: boolean; }

export default function InterviewsTab({ isHRAdmin }: Props) {
  const [page, setPage] = useState(1);
  const { data: result, isLoading } = useInterviews({ page: String(page), page_size: "20" });
  const createInterview = useCreateInterview();
  const updateInterview = useUpdateInterview();
  const { data: employees } = useEmployees();
  const { data: appsData } = useApplications({ page: "1", page_size: "100", status: "shortlisted" });

  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [selectedInterview, setSelectedInterview] = useState<any>(null);
  const [scheduleForm, setScheduleForm] = useState({
    job_application_id: "", interviewer_id: "", scheduled_at: "",
    duration_minutes: "60", interview_type: "technical", location: "",
  });
  const [feedbackForm, setFeedbackForm] = useState({
    rating: "3", feedback: "", strengths: "", weaknesses: "", recommendation: "consider",
  });

  const handleSchedule = async () => {
    if (!scheduleForm.job_application_id || !scheduleForm.scheduled_at) {
      toast.error("Application and time are required"); return;
    }
    try {
      await createInterview.mutateAsync({
        ...scheduleForm,
        duration_minutes: parseInt(scheduleForm.duration_minutes),
        interviewer_id: scheduleForm.interviewer_id || null,
      });
      toast.success("Interview scheduled");
      setScheduleOpen(false);
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const openFeedback = (interview: any) => {
    setSelectedInterview(interview);
    setFeedbackForm({
      rating: String(interview.rating || 3),
      feedback: interview.feedback || "",
      strengths: interview.strengths || "",
      weaknesses: interview.weaknesses || "",
      recommendation: interview.recommendation || "consider",
    });
    setFeedbackOpen(true);
  };

  const handleFeedback = async () => {
    if (!selectedInterview) return;
    try {
      await updateInterview.mutateAsync({
        id: selectedInterview.id,
        body: {
          rating: parseInt(feedbackForm.rating),
          feedback: feedbackForm.feedback,
          strengths: feedbackForm.strengths,
          weaknesses: feedbackForm.weaknesses,
          recommendation: feedbackForm.recommendation,
          status: "completed",
        },
      });
      toast.success("Feedback submitted");
      setFeedbackOpen(false);
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const statusBadge = (status: string) => {
    const map: Record<string, string> = { scheduled: "badge-warning", completed: "badge-success", cancelled: "badge-destructive" };
    return <span className={map[status] || "badge-info"}>{status}</span>;
  };

  const columns: Column<any>[] = [
    { key: "candidate", header: "Candidate", render: (row) => row.job_applications?.candidates?.name || "—" },
    { key: "job", header: "Job", render: (row) => row.job_applications?.job_openings?.title || "—" },
    { key: "interviewer", header: "Interviewer", render: (row) => row.employees?.name || "—" },
    { key: "scheduled_at", header: "Scheduled", render: (row) => new Date(row.scheduled_at).toLocaleString() },
    { key: "interview_type", header: "Type", render: (row) => <span className="badge-info">{row.interview_type}</span> },
    { key: "status", header: "Status", render: (row) => statusBadge(row.status) },
    { key: "rating", header: "Rating", render: (row) => row.rating ? (
      <div className="flex items-center gap-1">
        {Array.from({ length: 5 }, (_, i) => (
          <Star key={i} className={`w-3.5 h-3.5 ${i < row.rating ? "fill-warning text-warning" : "text-muted"}`} />
        ))}
      </div>
    ) : <span className="text-muted-foreground">—</span> },
    {
      key: "actions",
      header: "Actions",
      render: (row) => (
        <Button variant="ghost" size="sm" onClick={() => openFeedback(row)}>
          <MessageSquare className="w-4 h-4 mr-1" />Feedback
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        {isHRAdmin && (
          <Button onClick={() => setScheduleOpen(true)}>
            <Plus className="w-4 h-4 mr-2" />Schedule Interview
          </Button>
        )}
      </div>

      <DataTable
        columns={columns}
        data={result?.data || []}
        keyExtractor={(item: any) => item.id}
        emptyMessage="No interviews scheduled"
        pagination={{
          page,
          pageSize: 20,
          total: result?.total || 0,
          onPageChange: setPage,
        }}
      />

      {/* Schedule Dialog */}
      <Dialog open={scheduleOpen} onOpenChange={setScheduleOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Schedule Interview</DialogTitle></DialogHeader>
          <div className="grid gap-4">
            <div>
              <Label>Application *</Label>
              <Select value={scheduleForm.job_application_id} onValueChange={v => setScheduleForm(f => ({ ...f, job_application_id: v }))}>
                <SelectTrigger><SelectValue placeholder="Select application" /></SelectTrigger>
                <SelectContent>
                  {(appsData?.data || []).map((a: any) => (
                    <SelectItem key={a.id} value={a.id}>
                      {a.candidates?.name} — {a.job_openings?.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Interviewer</Label>
              <Select value={scheduleForm.interviewer_id} onValueChange={v => setScheduleForm(f => ({ ...f, interviewer_id: v }))}>
                <SelectTrigger><SelectValue placeholder="Select interviewer" /></SelectTrigger>
                <SelectContent>
                  {(employees || []).map((e: any) => (
                    <SelectItem key={e.id} value={e.id}>{e.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Date & Time *</Label>
                <Input type="datetime-local" value={scheduleForm.scheduled_at} onChange={e => setScheduleForm(f => ({ ...f, scheduled_at: e.target.value }))} />
              </div>
              <div>
                <Label>Duration (min)</Label>
                <Input type="number" value={scheduleForm.duration_minutes} onChange={e => setScheduleForm(f => ({ ...f, duration_minutes: e.target.value }))} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Type</Label>
                <Select value={scheduleForm.interview_type} onValueChange={v => setScheduleForm(f => ({ ...f, interview_type: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="technical">Technical</SelectItem>
                    <SelectItem value="hr">HR</SelectItem>
                    <SelectItem value="behavioral">Behavioral</SelectItem>
                    <SelectItem value="cultural">Cultural Fit</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Location</Label>
                <Input value={scheduleForm.location} onChange={e => setScheduleForm(f => ({ ...f, location: e.target.value }))} placeholder="Room / Link" />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setScheduleOpen(false)}>Cancel</Button>
            <Button onClick={handleSchedule} disabled={createInterview.isPending}>Schedule</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Feedback Dialog */}
      <Dialog open={feedbackOpen} onOpenChange={setFeedbackOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Interview Feedback</DialogTitle></DialogHeader>
          <div className="grid gap-4">
            <div>
              <Label>Rating (1-5)</Label>
              <div className="flex gap-2 mt-1">
                {[1, 2, 3, 4, 5].map(r => (
                  <button key={r} onClick={() => setFeedbackForm(f => ({ ...f, rating: String(r) }))}
                    className="p-1 rounded hover:bg-muted transition-colors">
                    <Star className={`w-6 h-6 ${r <= parseInt(feedbackForm.rating) ? "fill-warning text-warning" : "text-muted-foreground"}`} />
                  </button>
                ))}
              </div>
            </div>
            <div><Label>Feedback</Label><Textarea value={feedbackForm.feedback} onChange={e => setFeedbackForm(f => ({ ...f, feedback: e.target.value }))} rows={3} /></div>
            <div><Label>Strengths</Label><Textarea value={feedbackForm.strengths} onChange={e => setFeedbackForm(f => ({ ...f, strengths: e.target.value }))} rows={2} /></div>
            <div><Label>Areas of Improvement</Label><Textarea value={feedbackForm.weaknesses} onChange={e => setFeedbackForm(f => ({ ...f, weaknesses: e.target.value }))} rows={2} /></div>
            <div>
              <Label>Recommendation</Label>
              <Select value={feedbackForm.recommendation} onValueChange={v => setFeedbackForm(f => ({ ...f, recommendation: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="strong_hire">Strong Hire</SelectItem>
                  <SelectItem value="hire">Hire</SelectItem>
                  <SelectItem value="consider">Consider</SelectItem>
                  <SelectItem value="no_hire">No Hire</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setFeedbackOpen(false)}>Cancel</Button>
            <Button onClick={handleFeedback} disabled={updateInterview.isPending}>Submit Feedback</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
