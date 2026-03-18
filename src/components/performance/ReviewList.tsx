import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { reviewService, REVIEW_CRITERIA, RATING_LABELS, type PerformanceReview, type AISummary } from "@/services/performanceReviewService";
import { useAuth } from "@/contexts/AuthContext";
import { isHROrAdmin } from "@/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SelfReviewForm, ManagerReviewForm, HRFinalizeForm, PeerFeedbackForm } from "./ReviewForms";
import SearchInput from "@/components/shared/SearchInput";
import LoadingSpinner from "@/components/shared/LoadingSpinner";
import { toast } from "sonner";
import { Eye, Star, FileText, Users, MessageSquare, Brain, Download } from "lucide-react";
import { motion } from "framer-motion";

const STATUS_LABELS: Record<string, string> = {
  pending_self_review: "Pending Self Review",
  pending_manager_review: "Pending Manager Review",
  pending_hr_review: "Pending HR Review",
  finalized: "Finalized",
};

const STATUS_VARIANT: Record<string, "default" | "secondary" | "outline" | "destructive"> = {
  pending_self_review: "outline",
  pending_manager_review: "secondary",
  pending_hr_review: "default",
  finalized: "default",
};

function getScoreColor(score: number): string {
  if (score >= 80) return "text-success";
  if (score >= 60) return "text-warning";
  if (score >= 40) return "text-orange-500";
  return "text-destructive";
}

function getScoreLabel(score: number): string {
  if (score >= 90) return "Exceptional";
  if (score >= 80) return "Excellent";
  if (score >= 70) return "Good";
  if (score >= 60) return "Satisfactory";
  if (score >= 40) return "Needs Improvement";
  return "Unsatisfactory";
}

interface ReviewListProps {
  mode: "my" | "team" | "all";
  cycleId?: string;
}

export function ReviewList({ mode, cycleId }: ReviewListProps) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const isAdmin = isHROrAdmin(user?.role);
  const [search, setSearch] = useState("");
  const [selectedReview, setSelectedReview] = useState<string | null>(null);
  const [showPeerFeedback, setShowPeerFeedback] = useState<string | null>(null);
  const [showAISummary, setShowAISummary] = useState<string | null>(null);

  const queryFn = mode === "my"
    ? reviewService.getMyReviews
    : mode === "team"
    ? () => reviewService.getTeamReviews(cycleId)
    : () => reviewService.getAllReviews(cycleId);

  const { data: reviews = [], isLoading } = useQuery({
    queryKey: ["reviews", mode, cycleId],
    queryFn,
  });

  const selfSubmitMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => reviewService.submitSelfReview(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["reviews"] });
      qc.invalidateQueries({ queryKey: ["review-dashboard"] });
      toast.success("Self review submitted");
      setSelectedReview(null);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const selfDraftMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => reviewService.saveSelfReviewDraft(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["reviews"] });
      toast.success("Draft saved");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const managerSubmitMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => reviewService.submitManagerReview(id, data),
    onSuccess: (result) => {
      qc.invalidateQueries({ queryKey: ["reviews"] });
      qc.invalidateQueries({ queryKey: ["review-dashboard"] });
      toast.success(`Manager review submitted. Score: ${result.overall_score}%`);
      setSelectedReview(null);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const hrFinalizeMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => reviewService.finalizeReview(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["reviews"] });
      qc.invalidateQueries({ queryKey: ["review-dashboard"] });
      toast.success("Review finalized and locked");
      setSelectedReview(null);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const peerFeedbackMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => reviewService.submitPeerFeedback(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["reviews"] });
      toast.success("Peer feedback submitted");
      setShowPeerFeedback(null);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const filtered = reviews.filter((r) => {
    const name = r.employees?.name || "";
    return name.toLowerCase().includes(search.toLowerCase());
  });

  const activeReview = selectedReview ? reviews.find((r) => r.id === selectedReview) : null;

  if (isLoading) return <LoadingSpinner />;

  return (
    <div className="space-y-4">
      {mode !== "my" && (
        <SearchInput value={search} onChange={setSearch} placeholder="Search employees..." />
      )}

      {filtered.length === 0 ? (
        <p className="text-muted-foreground text-center py-8">No reviews found</p>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((review) => (
            <ReviewCard
              key={review.id}
              review={review}
              mode={mode}
              onView={() => setSelectedReview(review.id)}
              onPeerFeedback={() => setShowPeerFeedback(review.id)}
              onAISummary={() => setShowAISummary(review.id)}
              showPeerAction={mode !== "my"}
              showAIAction={isAdmin || user?.role === "manager"}
            />
          ))}
        </div>
      )}

      {/* Review Detail Dialog */}
      <Dialog open={!!selectedReview} onOpenChange={() => setSelectedReview(null)}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {activeReview?.employees?.name || "Performance Review"}
              {activeReview && (
                <Badge className="ml-2" variant={STATUS_VARIANT[activeReview.status] || "outline"}>
                  {STATUS_LABELS[activeReview.status] || activeReview.status}
                </Badge>
              )}
            </DialogTitle>
          </DialogHeader>

          {activeReview && (
            <>
              {/* Self Review Form (employee view, pending self review) */}
              {mode === "my" && activeReview.status === "pending_self_review" && (
                <SelfReviewForm
                  review={activeReview}
                  onSubmit={async (data) => { selfSubmitMutation.mutate({ id: activeReview.id, data }); }}
                  onSaveDraft={async (data) => { selfDraftMutation.mutate({ id: activeReview.id, data }); }}
                  isPending={selfSubmitMutation.isPending || selfDraftMutation.isPending}
                />
              )}

              {/* Manager Review Form */}
              {(mode === "team" || mode === "all") && activeReview.status === "pending_manager_review" && (user?.role === "manager" || isAdmin) && (
                <ManagerReviewForm
                  review={activeReview}
                  onSubmit={async (data) => { managerSubmitMutation.mutate({ id: activeReview.id, data }); }}
                  isPending={managerSubmitMutation.isPending}
                />
              )}

              {/* HR Finalize Form */}
              {mode === "all" && activeReview.status === "pending_hr_review" && isAdmin && (
                <HRFinalizeForm
                  review={activeReview}
                  onFinalize={async (data) => { hrFinalizeMutation.mutate({ id: activeReview.id, data }); }}
                  isPending={hrFinalizeMutation.isPending}
                />
              )}

              {/* Read-only view for finalized or other statuses */}
              {(activeReview.is_locked || (mode === "my" && activeReview.status !== "pending_self_review")) && (
                <ReviewReadonlyView review={activeReview} />
              )}
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Peer Feedback Dialog */}
      <Dialog open={!!showPeerFeedback} onOpenChange={() => setShowPeerFeedback(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Submit Peer Feedback</DialogTitle>
          </DialogHeader>
          {showPeerFeedback && (
            <PeerFeedbackForm
              reviewId={showPeerFeedback}
              onSubmit={async (data) => { peerFeedbackMutation.mutate({ id: showPeerFeedback, data }); }}
              isPending={peerFeedbackMutation.isPending}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* AI Summary Dialog */}
      <Dialog open={!!showAISummary} onOpenChange={() => setShowAISummary(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Brain className="w-5 h-5" /> AI Performance Summary</DialogTitle>
          </DialogHeader>
          {showAISummary && <AISummaryView reviewId={showAISummary} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ReviewCard({ review, mode, onView, onPeerFeedback, onAISummary, showPeerAction, showAIAction }: {
  review: PerformanceReview;
  mode: string;
  onView: () => void;
  onPeerFeedback: () => void;
  onAISummary: () => void;
  showPeerAction: boolean;
  showAIAction: boolean;
}) {
  const empName = review.employees?.name || "Unknown";
  const initials = empName.split(" ").map(n => n[0]).join("").slice(0, 2);
  const cycleName = review.review_cycles?.title || "";

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
      <Card className="hover:shadow-md transition-shadow">
        <CardContent className="p-4">
          <div className="flex items-start gap-3 mb-3">
            <Avatar className="h-10 w-10">
              <AvatarFallback className="bg-primary/10 text-primary text-sm font-semibold">{initials}</AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <h4 className="font-semibold text-sm truncate">{empName}</h4>
              <p className="text-xs text-muted-foreground">{review.employees?.departments?.name || "—"}</p>
              {cycleName && <p className="text-xs text-muted-foreground">{cycleName}</p>}
            </div>
            <div className="text-right">
              {review.overall_score > 0 && (
                <>
                  <p className={`text-xl font-bold ${getScoreColor(review.overall_score)}`}>{review.overall_score}%</p>
                  <Badge variant="outline" className="text-[10px]">{getScoreLabel(review.overall_score)}</Badge>
                </>
              )}
            </div>
          </div>

          <Badge variant={STATUS_VARIANT[review.status] || "outline"} className="mb-3">
            {STATUS_LABELS[review.status] || review.status}
          </Badge>

          {review.manager_recommendation && (
            <p className="text-xs text-muted-foreground mb-2">
              Recommendation: <span className="capitalize font-medium">{review.manager_recommendation.replace("_", " ")}</span>
            </p>
          )}

          <div className="flex gap-2 mt-2">
            <Button size="sm" variant="outline" className="flex-1" onClick={onView}>
              <Eye className="w-3 h-3 mr-1" /> View
            </Button>
            {showPeerAction && review.status !== "pending_self_review" && (
              <Button size="sm" variant="ghost" onClick={onPeerFeedback} title="Peer Feedback">
                <MessageSquare className="w-3 h-3" />
              </Button>
            )}
            {showAIAction && review.overall_score > 0 && (
              <Button size="sm" variant="ghost" onClick={onAISummary} title="AI Summary">
                <Brain className="w-3 h-3" />
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

function ReviewReadonlyView({ review }: { review: PerformanceReview }) {
  const ratings = review.review_criteria_ratings || [];
  const selfAssessment = Array.isArray(review.self_assessments) ? review.self_assessments[0] : review.self_assessments;
  const peerFeedback = review.peer_feedback || [];

  return (
    <Tabs defaultValue="ratings" className="space-y-4">
      <TabsList className="grid w-full grid-cols-3">
        <TabsTrigger value="ratings">Ratings</TabsTrigger>
        <TabsTrigger value="self-assessment">Self Assessment</TabsTrigger>
        <TabsTrigger value="feedback">Peer Feedback ({peerFeedback.length})</TabsTrigger>
      </TabsList>

      <TabsContent value="ratings" className="space-y-3">
        {REVIEW_CRITERIA.map((c) => {
          const rating = ratings.find((r) => r.criteria === c.key);
          return (
            <Card key={c.key}>
              <CardContent className="p-3">
                <h4 className="font-semibold text-sm mb-1">{c.label}</h4>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-muted-foreground text-xs">Self:</span>
                    <span className="ml-1 font-medium">{rating?.self_rating || "—"}/5</span>
                    {rating?.self_comment && <p className="text-xs text-muted-foreground italic mt-1">{rating.self_comment}</p>}
                  </div>
                  <div>
                    <span className="text-muted-foreground text-xs">Manager:</span>
                    <span className="ml-1 font-medium">{rating?.manager_rating || "—"}/5</span>
                    {rating?.manager_comment && <p className="text-xs text-muted-foreground italic mt-1">{rating.manager_comment}</p>}
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
        {review.hr_comments && (
          <Card>
            <CardContent className="p-3">
              <h4 className="font-semibold text-sm mb-1">HR Comments</h4>
              <p className="text-sm text-muted-foreground">{review.hr_comments}</p>
            </CardContent>
          </Card>
        )}
      </TabsContent>

      <TabsContent value="self-assessment">
        {selfAssessment ? (
          <div className="space-y-3">
            {[
              { label: "Achievements", value: selfAssessment.achievements },
              { label: "Projects Worked On", value: selfAssessment.projects_worked_on },
              { label: "Challenges Faced", value: selfAssessment.challenges_faced },
              { label: "Skills Learned", value: selfAssessment.skills_learned },
              { label: "Suggestions", value: selfAssessment.suggestions },
            ].map((item) => item.value && (
              <Card key={item.label}>
                <CardContent className="p-3">
                  <h4 className="font-semibold text-sm mb-1">{item.label}</h4>
                  <p className="text-sm text-muted-foreground whitespace-pre-wrap">{item.value}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <p className="text-muted-foreground text-center py-4">No self assessment submitted</p>
        )}
      </TabsContent>

      <TabsContent value="feedback">
        {peerFeedback.length === 0 ? (
          <p className="text-muted-foreground text-center py-4">No peer feedback yet</p>
        ) : (
          <div className="space-y-3">
            {peerFeedback.map((fb) => (
              <Card key={fb.id}>
                <CardContent className="p-3">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium capitalize">{fb.relationship} Feedback</span>
                    {fb.overall_rating && <Badge variant="outline">{fb.overall_rating}/5 ★</Badge>}
                  </div>
                  {fb.strengths && <p className="text-xs text-muted-foreground"><strong>Strengths:</strong> {fb.strengths}</p>}
                  {fb.areas_for_improvement && <p className="text-xs text-muted-foreground"><strong>Areas to Improve:</strong> {fb.areas_for_improvement}</p>}
                  {fb.comments && <p className="text-xs text-muted-foreground mt-1">{fb.comments}</p>}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </TabsContent>
    </Tabs>
  );
}

function AISummaryView({ reviewId }: { reviewId: string }) {
  const { data: summary, isLoading } = useQuery({
    queryKey: ["ai-summary", reviewId],
    queryFn: () => reviewService.getAISummary(reviewId),
  });

  if (isLoading) return <LoadingSpinner />;
  if (!summary) return <p className="text-muted-foreground">Unable to generate summary</p>;

  return (
    <div className="space-y-4">
      <div className="text-center">
        <p className="text-sm text-muted-foreground">{summary.employee_name}</p>
        <p className={`text-3xl font-bold ${getScoreColor(summary.overall_score)}`}>{summary.overall_score}%</p>
        <Badge variant="outline">{getScoreLabel(summary.overall_score)}</Badge>
      </div>

      {summary.strengths.length > 0 && (
        <div>
          <h4 className="font-semibold text-sm text-success mb-1">✅ Strengths</h4>
          <ul className="text-sm space-y-1">{summary.strengths.map((s) => <li key={s}>• {s}</li>)}</ul>
        </div>
      )}

      {summary.areas_for_improvement.length > 0 && (
        <div>
          <h4 className="font-semibold text-sm text-warning mb-1">⚠️ Areas for Improvement</h4>
          <ul className="text-sm space-y-1">{summary.areas_for_improvement.map((s) => <li key={s}>• {s}</li>)}</ul>
        </div>
      )}

      {summary.training_recommendations.length > 0 && (
        <div>
          <h4 className="font-semibold text-sm text-primary mb-1">📚 Training Recommendations</h4>
          <ul className="text-sm space-y-1">{summary.training_recommendations.map((s) => <li key={s}>• {s}</li>)}</ul>
        </div>
      )}

      {summary.skill_gaps.length > 0 && summary.skill_gaps[0] !== "None identified" && (
        <div>
          <h4 className="font-semibold text-sm text-destructive mb-1">🔍 Skill Gaps</h4>
          <ul className="text-sm space-y-1">{summary.skill_gaps.map((s) => <li key={s}>• {s}</li>)}</ul>
        </div>
      )}
    </div>
  );
}

export function ExportButton({ cycleId }: { cycleId?: string }) {
  const exportMutation = useMutation({
    mutationFn: () => reviewService.exportReviews(cycleId),
    onSuccess: (data) => {
      const rows = data.map((r: any) => {
        const ratings = r.review_criteria_ratings || [];
        return {
          Employee: r.employees?.name || "",
          "Employee ID": r.employees?.employee_id || "",
          Department: r.employees?.departments?.name || "",
          "Overall Score": r.overall_score,
          Status: r.status,
          ...REVIEW_CRITERIA.reduce((acc, c) => {
            const rating = ratings.find((rt: any) => rt.criteria === c.key);
            acc[`${c.label} (Self)`] = rating?.self_rating || "";
            acc[`${c.label} (Manager)`] = rating?.manager_rating || "";
            return acc;
          }, {} as Record<string, any>),
        };
      });

      const headers = Object.keys(rows[0] || {});
      const csv = [
        headers.join(","),
        ...rows.map((r: Record<string, any>) => headers.map((h) => `"${String(r[h] || "").replace(/"/g, '""')}"`).join(",")),
      ].join("\n");

      const blob = new Blob([csv], { type: "text/csv" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.download = `performance-reviews-export.csv`;
      a.href = url;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("Export downloaded");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Button variant="outline" size="sm" onClick={() => exportMutation.mutate()} disabled={exportMutation.isPending}>
      <Download className="w-4 h-4 mr-1" /> Export CSV
    </Button>
  );
}
