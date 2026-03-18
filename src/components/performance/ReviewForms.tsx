import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { REVIEW_CRITERIA, RATING_LABELS, type PerformanceReview, type CriteriaRating } from "@/services/performanceReviewService";
import { toast } from "sonner";
import { Star, Save, Send } from "lucide-react";

interface SelfReviewFormProps {
  review: PerformanceReview;
  onSubmit: (data: { ratings: { criteria: string; rating: number; comment?: string }[]; self_assessment: any }) => Promise<void>;
  onSaveDraft: (data: { ratings: { criteria: string; rating: number; comment?: string }[]; self_assessment: any }) => Promise<void>;
  isPending: boolean;
}

export function SelfReviewForm({ review, onSubmit, onSaveDraft, isPending }: SelfReviewFormProps) {
  const existingRatings = review.review_criteria_ratings || [];
  const existingSA = Array.isArray(review.self_assessments) ? review.self_assessments[0] : review.self_assessments;

  const [ratings, setRatings] = useState<Record<string, { rating: number; comment: string }>>(
    REVIEW_CRITERIA.reduce((acc, c) => {
      const existing = existingRatings.find((r) => r.criteria === c.key);
      acc[c.key] = { rating: existing?.self_rating || 0, comment: existing?.self_comment || "" };
      return acc;
    }, {} as Record<string, { rating: number; comment: string }>)
  );

  const [selfAssessment, setSelfAssessment] = useState({
    achievements: existingSA?.achievements || "",
    projects_worked_on: existingSA?.projects_worked_on || "",
    challenges_faced: existingSA?.challenges_faced || "",
    skills_learned: existingSA?.skills_learned || "",
    suggestions: existingSA?.suggestions || "",
  });

  const buildData = () => ({
    ratings: Object.entries(ratings).map(([criteria, { rating, comment }]) => ({ criteria, rating, comment })),
    self_assessment: selfAssessment,
  });

  const allRated = Object.values(ratings).every((r) => r.rating > 0);

  return (
    <Tabs defaultValue="ratings" className="space-y-4">
      <TabsList className="grid w-full grid-cols-2">
        <TabsTrigger value="ratings">Evaluation Criteria</TabsTrigger>
        <TabsTrigger value="self-assessment">Self Assessment</TabsTrigger>
      </TabsList>

      <TabsContent value="ratings" className="space-y-3">
        {REVIEW_CRITERIA.map((c) => (
          <Card key={c.key}>
            <CardContent className="p-4">
              <div className="flex items-start justify-between mb-2">
                <div>
                  <h4 className="font-semibold text-sm">{c.label}</h4>
                  <p className="text-xs text-muted-foreground">{c.description}</p>
                </div>
                <div className="flex items-center gap-1">
                  {ratings[c.key]?.rating > 0 && (
                    <Badge variant="outline" className="text-xs">
                      {RATING_LABELS[ratings[c.key].rating]}
                    </Badge>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2 mb-2">
                <Label className="text-xs w-14 shrink-0">Rating:</Label>
                <Select
                  value={String(ratings[c.key]?.rating || "")}
                  onValueChange={(v) => setRatings({ ...ratings, [c.key]: { ...ratings[c.key], rating: parseInt(v) } })}
                >
                  <SelectTrigger className="w-40 h-8 text-sm">
                    <SelectValue placeholder="Select rating" />
                  </SelectTrigger>
                  <SelectContent>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <SelectItem key={n} value={String(n)}>
                        <span className="flex items-center gap-1">
                          {n} <Star className="w-3 h-3" /> — {RATING_LABELS[n]}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Textarea
                placeholder="Add comments (optional)..."
                value={ratings[c.key]?.comment || ""}
                onChange={(e) => setRatings({ ...ratings, [c.key]: { ...ratings[c.key], comment: e.target.value } })}
                className="min-h-[60px] text-sm"
              />
            </CardContent>
          </Card>
        ))}
      </TabsContent>

      <TabsContent value="self-assessment" className="space-y-4">
        <div>
          <Label>Achievements this period</Label>
          <Textarea
            value={selfAssessment.achievements}
            onChange={(e) => setSelfAssessment({ ...selfAssessment, achievements: e.target.value })}
            placeholder="List your key achievements..."
            className="min-h-[80px]"
          />
        </div>
        <div>
          <Label>Projects worked on</Label>
          <Textarea
            value={selfAssessment.projects_worked_on}
            onChange={(e) => setSelfAssessment({ ...selfAssessment, projects_worked_on: e.target.value })}
            placeholder="Describe the projects you contributed to..."
            className="min-h-[80px]"
          />
        </div>
        <div>
          <Label>Challenges faced</Label>
          <Textarea
            value={selfAssessment.challenges_faced}
            onChange={(e) => setSelfAssessment({ ...selfAssessment, challenges_faced: e.target.value })}
            placeholder="What challenges did you encounter?"
            className="min-h-[80px]"
          />
        </div>
        <div>
          <Label>Skills learned</Label>
          <Textarea
            value={selfAssessment.skills_learned}
            onChange={(e) => setSelfAssessment({ ...selfAssessment, skills_learned: e.target.value })}
            placeholder="What new skills did you develop?"
            className="min-h-[80px]"
          />
        </div>
        <div>
          <Label>Suggestions for improvement</Label>
          <Textarea
            value={selfAssessment.suggestions}
            onChange={(e) => setSelfAssessment({ ...selfAssessment, suggestions: e.target.value })}
            placeholder="Any suggestions for improvement?"
            className="min-h-[80px]"
          />
        </div>
      </TabsContent>

      <div className="flex justify-end gap-2 pt-2 border-t">
        <Button variant="outline" onClick={() => onSaveDraft(buildData())} disabled={isPending}>
          <Save className="w-4 h-4 mr-1" /> Save Draft
        </Button>
        <Button onClick={() => onSubmit(buildData())} disabled={!allRated || isPending}>
          <Send className="w-4 h-4 mr-1" /> Submit Self Review
        </Button>
      </div>
    </Tabs>
  );
}

interface ManagerReviewFormProps {
  review: PerformanceReview;
  onSubmit: (data: { ratings: { criteria: string; rating: number; comment?: string }[]; recommendation?: string }) => Promise<void>;
  isPending: boolean;
}

export function ManagerReviewForm({ review, onSubmit, isPending }: ManagerReviewFormProps) {
  const existingRatings = review.review_criteria_ratings || [];
  const existingSA = Array.isArray(review.self_assessments) ? review.self_assessments[0] : review.self_assessments;

  const [ratings, setRatings] = useState<Record<string, { rating: number; comment: string }>>(
    REVIEW_CRITERIA.reduce((acc, c) => {
      const existing = existingRatings.find((r) => r.criteria === c.key);
      acc[c.key] = { rating: existing?.manager_rating || 0, comment: existing?.manager_comment || "" };
      return acc;
    }, {} as Record<string, { rating: number; comment: string }>)
  );

  const [recommendation, setRecommendation] = useState(review.manager_recommendation || "");
  const allRated = Object.values(ratings).every((r) => r.rating > 0);

  return (
    <div className="space-y-4">
      {/* Show employee's self ratings for reference */}
      <div className="bg-muted/50 rounded-lg p-4 mb-4">
        <h4 className="font-semibold text-sm mb-2">Employee Self Assessment</h4>
        {existingSA ? (
          <div className="space-y-2 text-sm text-muted-foreground">
            {existingSA.achievements && <p><strong>Achievements:</strong> {existingSA.achievements}</p>}
            {existingSA.projects_worked_on && <p><strong>Projects:</strong> {existingSA.projects_worked_on}</p>}
            {existingSA.challenges_faced && <p><strong>Challenges:</strong> {existingSA.challenges_faced}</p>}
            {existingSA.skills_learned && <p><strong>Skills Learned:</strong> {existingSA.skills_learned}</p>}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">No self assessment submitted</p>
        )}
      </div>

      <h4 className="font-semibold text-sm">Manager Ratings</h4>
      {REVIEW_CRITERIA.map((c) => {
        const selfRating = existingRatings.find((r) => r.criteria === c.key);
        return (
          <Card key={c.key}>
            <CardContent className="p-4">
              <div className="flex items-start justify-between mb-2">
                <div>
                  <h4 className="font-semibold text-sm">{c.label}</h4>
                  <p className="text-xs text-muted-foreground">{c.description}</p>
                </div>
                {selfRating?.self_rating && (
                  <Badge variant="secondary" className="text-xs">
                    Self: {selfRating.self_rating}★
                  </Badge>
                )}
              </div>
              {selfRating?.self_comment && (
                <p className="text-xs text-muted-foreground italic mb-2">Employee: "{selfRating.self_comment}"</p>
              )}
              <div className="flex items-center gap-2 mb-2">
                <Label className="text-xs w-14 shrink-0">Rating:</Label>
                <Select
                  value={String(ratings[c.key]?.rating || "")}
                  onValueChange={(v) => setRatings({ ...ratings, [c.key]: { ...ratings[c.key], rating: parseInt(v) } })}
                >
                  <SelectTrigger className="w-40 h-8 text-sm">
                    <SelectValue placeholder="Select rating" />
                  </SelectTrigger>
                  <SelectContent>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <SelectItem key={n} value={String(n)}>
                        {n} ★ — {RATING_LABELS[n]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Textarea
                placeholder="Manager comments..."
                value={ratings[c.key]?.comment || ""}
                onChange={(e) => setRatings({ ...ratings, [c.key]: { ...ratings[c.key], comment: e.target.value } })}
                className="min-h-[60px] text-sm"
              />
            </CardContent>
          </Card>
        );
      })}

      <div>
        <Label>Recommendation</Label>
        <Select value={recommendation} onValueChange={setRecommendation}>
          <SelectTrigger><SelectValue placeholder="Select recommendation" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="promotion">Promote</SelectItem>
            <SelectItem value="training">Recommend Training</SelectItem>
            <SelectItem value="improvement_plan">Improvement Plan</SelectItem>
            <SelectItem value="no_change">No Change</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="flex justify-end pt-2 border-t">
        <Button onClick={() => onSubmit({
          ratings: Object.entries(ratings).map(([criteria, { rating, comment }]) => ({ criteria, rating, comment })),
          recommendation,
        })} disabled={!allRated || isPending}>
          <Send className="w-4 h-4 mr-1" /> Submit Manager Review
        </Button>
      </div>
    </div>
  );
}

interface HRFinalizeFormProps {
  review: PerformanceReview;
  onFinalize: (data: { hr_comments?: string; final_score?: number }) => Promise<void>;
  isPending: boolean;
}

export function HRFinalizeForm({ review, onFinalize, isPending }: HRFinalizeFormProps) {
  const [hrComments, setHrComments] = useState(review.hr_comments || "");
  const [finalScore, setFinalScore] = useState(String(review.overall_score));

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4 text-sm">
        <div><strong>Manager Recommendation:</strong> {review.manager_recommendation || "—"}</div>
        <div><strong>Current Score:</strong> {review.overall_score}%</div>
      </div>

      <div>
        <Label>Adjust Final Score (optional)</Label>
        <Input type="number" min={0} max={100} value={finalScore} onChange={(e) => setFinalScore(e.target.value)} />
      </div>

      <div>
        <Label>HR Comments</Label>
        <Textarea
          value={hrComments}
          onChange={(e) => setHrComments(e.target.value)}
          placeholder="Add HR review comments..."
          className="min-h-[100px]"
        />
      </div>

      <div className="flex justify-end pt-2 border-t">
        <Button
          onClick={() => onFinalize({
            hr_comments: hrComments || undefined,
            final_score: finalScore ? parseInt(finalScore) : undefined,
          })}
          disabled={isPending}
        >
          Finalize & Lock Review
        </Button>
      </div>
    </div>
  );
}

interface PeerFeedbackFormProps {
  reviewId: string;
  onSubmit: (data: { overall_rating: number; strengths: string; areas_for_improvement: string; comments?: string }) => Promise<void>;
  isPending: boolean;
}

export function PeerFeedbackForm({ reviewId, onSubmit, isPending }: PeerFeedbackFormProps) {
  const [rating, setRating] = useState(0);
  const [strengths, setStrengths] = useState("");
  const [improvements, setImprovements] = useState("");
  const [comments, setComments] = useState("");

  return (
    <div className="space-y-4">
      <div>
        <Label>Overall Rating</Label>
        <Select value={String(rating || "")} onValueChange={(v) => setRating(parseInt(v))}>
          <SelectTrigger><SelectValue placeholder="Select rating" /></SelectTrigger>
          <SelectContent>
            {[1, 2, 3, 4, 5].map((n) => (
              <SelectItem key={n} value={String(n)}>{n} ★ — {RATING_LABELS[n]}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div>
        <Label>Strengths</Label>
        <Textarea value={strengths} onChange={(e) => setStrengths(e.target.value)} placeholder="What are their strengths?" />
      </div>
      <div>
        <Label>Areas for Improvement</Label>
        <Textarea value={improvements} onChange={(e) => setImprovements(e.target.value)} placeholder="Where can they improve?" />
      </div>
      <div>
        <Label>Additional Comments</Label>
        <Textarea value={comments} onChange={(e) => setComments(e.target.value)} placeholder="Any other feedback?" />
      </div>
      <div className="flex justify-end">
        <Button onClick={() => onSubmit({ overall_rating: rating, strengths, areas_for_improvement: improvements, comments })} disabled={!rating || isPending}>
          Submit Feedback
        </Button>
      </div>
    </div>
  );
}
