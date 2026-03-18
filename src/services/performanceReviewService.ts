import { supabase } from "@/integrations/supabase/client";

const PROJECT_ID = import.meta.env.VITE_SUPABASE_PROJECT_ID;

async function callReviewAPI<T>(
  method: string,
  action: string,
  id?: string,
  body?: unknown,
  extraParams?: Record<string, string>
): Promise<T> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error("Not authenticated");

  const url = new URL(`https://${PROJECT_ID}.supabase.co/functions/v1/performance-reviews`);
  url.searchParams.set("action", action);
  if (id) url.searchParams.set("id", id);
  if (extraParams) {
    for (const [k, v] of Object.entries(extraParams)) {
      if (v) url.searchParams.set(k, v);
    }
  }

  const res = await fetch(url.toString(), {
    method,
    headers: {
      Authorization: `Bearer ${session.access_token}`,
      "Content-Type": "application/json",
      apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data as T;
}

export interface ReviewTemplate {
  id: string;
  name: string;
  description: string | null;
  is_default: boolean;
  self_weight: number;
  manager_weight: number;
  peer_weight: number;
  created_by: string;
  created_at: string;
  review_template_criteria?: TemplateCriteria[];
}

export interface TemplateCriteria {
  id: string;
  template_id: string;
  key: string;
  label: string;
  description: string | null;
  weight: number;
  sort_order: number;
}

export interface ReviewCycle {
  id: string;
  title: string;
  period_type: string;
  year: number;
  start_date: string;
  end_date: string;
  status: string;
  created_by: string;
  created_at: string;
  template_id: string | null;
  self_weight: number;
  manager_weight: number;
  peer_weight: number;
  review_templates?: { id: string; name: string } | null;
}

export interface CriteriaRating {
  id: string;
  review_id: string;
  criteria: string;
  self_rating: number | null;
  manager_rating: number | null;
  self_comment: string | null;
  manager_comment: string | null;
}

export interface SelfAssessment {
  id: string;
  review_id: string;
  achievements: string | null;
  projects_worked_on: string | null;
  challenges_faced: string | null;
  skills_learned: string | null;
  suggestions: string | null;
}

export interface PeerFeedbackEntry {
  id: string;
  review_id: string;
  reviewer_employee_id: string | null;
  relationship: string;
  overall_rating: number | null;
  strengths: string | null;
  areas_for_improvement: string | null;
  comments: string | null;
  is_anonymous: boolean;
  reviewer_emp?: { name: string } | null;
}

export interface PerformanceReview {
  id: string;
  cycle_id: string;
  employee_id: string;
  reviewer_id: string | null;
  status: string;
  overall_score: number;
  manager_recommendation: string | null;
  hr_comments: string | null;
  is_locked: boolean;
  self_review_submitted_at: string | null;
  manager_review_submitted_at: string | null;
  hr_finalized_at: string | null;
  created_at: string;
  employees?: {
    id: string;
    name: string;
    employee_id: string;
    departments?: { name: string } | null;
    avatar_url?: string | null;
  } | null;
  review_cycles?: ReviewCycle | null;
  review_criteria_ratings?: CriteriaRating[];
  self_assessments?: SelfAssessment | SelfAssessment[] | null;
  peer_feedback?: PeerFeedbackEntry[];
}

export interface DashboardStats {
  total: number;
  pending_self: number;
  pending_manager: number;
  pending_hr: number;
  finalized: number;
  avg_score: number;
  dept_stats: { name: string; count: number; avg_score: number }[];
  score_distribution: { range: string; count: number }[];
}

export interface AISummary {
  employee_name: string;
  overall_score: number;
  strengths: string[];
  areas_for_improvement: string[];
  peer_strengths: string[];
  peer_improvements: string[];
  training_recommendations: string[];
  achievements: string;
  skill_gaps: string[];
}

export const reviewService = {
  // Templates
  getTemplates: () => callReviewAPI<ReviewTemplate[]>("GET", "templates"),
  getTemplate: (id: string) => callReviewAPI<ReviewTemplate>("GET", "template", id),
  createTemplate: (data: { name: string; description?: string; criteria: { key: string; label: string; description?: string; weight?: number }[]; self_weight?: number; manager_weight?: number; peer_weight?: number }) =>
    callReviewAPI<ReviewTemplate>("POST", "create-template", undefined, data),
  updateTemplate: (id: string, data: any) => callReviewAPI<{ success: boolean }>("POST", "update-template", id, data),
  deleteTemplate: (id: string) => callReviewAPI<{ success: boolean }>("DELETE", "delete-template", id),

  // Cycles
  getCycles: () => callReviewAPI<ReviewCycle[]>("GET", "cycles"),
  createCycle: (data: Partial<ReviewCycle> & { status?: string }) => callReviewAPI<ReviewCycle>("POST", "create-cycle", undefined, data),
  activateCycle: (id: string) => callReviewAPI<{ success: boolean }>("POST", "activate-cycle", id),
  updateCycle: (id: string, data: Partial<ReviewCycle>) => callReviewAPI<{ success: boolean }>("PUT", "update-cycle", id, data),
  deleteCycle: (id: string) => callReviewAPI<{ success: boolean }>("DELETE", "delete-cycle", id),

  // Reviews
  getMyReviews: () => callReviewAPI<PerformanceReview[]>("GET", "my-reviews"),
  getTeamReviews: (cycleId?: string) => callReviewAPI<PerformanceReview[]>("GET", "team-reviews", undefined, undefined, cycleId ? { cycle_id: cycleId } : undefined),
  getAllReviews: (cycleId?: string) => callReviewAPI<PerformanceReview[]>("GET", "all-reviews", undefined, undefined, cycleId ? { cycle_id: cycleId } : undefined),
  getReviewDetail: (id: string) => callReviewAPI<PerformanceReview>("GET", "review", id),

  // Self Review
  submitSelfReview: (id: string, data: { ratings: { criteria: string; rating: number; comment?: string }[]; self_assessment: Partial<SelfAssessment> }) =>
    callReviewAPI<{ success: boolean }>("POST", "submit-self-review", id, data),
  saveSelfReviewDraft: (id: string, data: { ratings: { criteria: string; rating: number; comment?: string }[]; self_assessment: Partial<SelfAssessment> }) =>
    callReviewAPI<{ success: boolean; message: string }>("POST", "save-self-review-draft", id, data),

  // Manager Review
  submitManagerReview: (id: string, data: { ratings: { criteria: string; rating: number; comment?: string }[]; recommendation?: string }) =>
    callReviewAPI<{ success: boolean; overall_score: number }>("POST", "submit-manager-review", id, data),

  // HR
  finalizeReview: (id: string, data: { hr_comments?: string; final_score?: number }) =>
    callReviewAPI<{ success: boolean }>("POST", "finalize-review", id, data),

  // Peer Feedback
  submitPeerFeedback: (reviewId: string, data: { overall_rating: number; strengths: string; areas_for_improvement: string; comments?: string; relationship?: string }) =>
    callReviewAPI<{ success: boolean }>("POST", "submit-peer-feedback", reviewId, data),

  // Dashboard
  getDashboardStats: (cycleId?: string) => callReviewAPI<DashboardStats>("GET", "dashboard-stats", undefined, undefined, cycleId ? { cycle_id: cycleId } : undefined),

  // AI Summary
  getAISummary: (reviewId: string) => callReviewAPI<AISummary>("GET", "ai-summary", reviewId),

  // Export
  exportReviews: (cycleId?: string) => callReviewAPI<PerformanceReview[]>("POST", "export-reviews", undefined, { cycle_id: cycleId }),
};

// These are now dynamic from templates but kept as fallback
export const REVIEW_CRITERIA = [
  { key: "work_quality", label: "Work Quality", description: "Quality of work output and attention to detail" },
  { key: "productivity", label: "Productivity", description: "Efficiency and output volume" },
  { key: "communication", label: "Communication", description: "Verbal and written communication skills" },
  { key: "team_collaboration", label: "Team Collaboration", description: "Ability to work with team members" },
  { key: "problem_solving", label: "Problem Solving", description: "Analytical and problem-solving abilities" },
  { key: "attendance", label: "Attendance", description: "Punctuality and regular attendance" },
];

export const RATING_LABELS: Record<number, string> = {
  1: "Poor",
  2: "Below Average",
  3: "Average",
  4: "Good",
  5: "Excellent",
};
