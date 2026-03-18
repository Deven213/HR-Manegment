
-- Review Cycles table
CREATE TABLE public.review_cycles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  period_type TEXT NOT NULL DEFAULT 'quarterly',
  year INTEGER NOT NULL DEFAULT (EXTRACT(year FROM CURRENT_DATE))::integer,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft',
  created_by UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Performance Reviews table
CREATE TABLE public.performance_reviews (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  cycle_id UUID REFERENCES public.review_cycles(id) ON DELETE CASCADE NOT NULL,
  employee_id UUID REFERENCES public.employees(id) ON DELETE CASCADE NOT NULL,
  reviewer_id UUID REFERENCES public.employees(id) ON DELETE SET NULL,
  reviewer_user_id UUID,
  status TEXT NOT NULL DEFAULT 'pending_self_review',
  overall_score NUMERIC NOT NULL DEFAULT 0,
  manager_recommendation TEXT,
  hr_comments TEXT,
  is_locked BOOLEAN NOT NULL DEFAULT false,
  self_review_submitted_at TIMESTAMP WITH TIME ZONE,
  manager_review_submitted_at TIMESTAMP WITH TIME ZONE,
  hr_finalized_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(cycle_id, employee_id)
);

-- Review Criteria Ratings table
CREATE TABLE public.review_criteria_ratings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  review_id UUID REFERENCES public.performance_reviews(id) ON DELETE CASCADE NOT NULL,
  criteria TEXT NOT NULL,
  self_rating INTEGER,
  manager_rating INTEGER,
  self_comment TEXT,
  manager_comment TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(review_id, criteria)
);

-- Self Assessments table
CREATE TABLE public.self_assessments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  review_id UUID REFERENCES public.performance_reviews(id) ON DELETE CASCADE NOT NULL UNIQUE,
  achievements TEXT,
  projects_worked_on TEXT,
  challenges_faced TEXT,
  skills_learned TEXT,
  suggestions TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Peer Feedback table (360°)
CREATE TABLE public.peer_feedback (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  review_id UUID REFERENCES public.performance_reviews(id) ON DELETE CASCADE NOT NULL,
  reviewer_employee_id UUID REFERENCES public.employees(id) ON DELETE SET NULL,
  relationship TEXT NOT NULL DEFAULT 'peer',
  overall_rating INTEGER,
  strengths TEXT,
  areas_for_improvement TEXT,
  comments TEXT,
  is_anonymous BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(review_id, reviewer_employee_id)
);

-- RLS policies
ALTER TABLE public.review_cycles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.performance_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.review_criteria_ratings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.self_assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.peer_feedback ENABLE ROW LEVEL SECURITY;

-- Review Cycles: HR/Admin can manage, all can view active
CREATE POLICY "HR and admins can manage review cycles" ON public.review_cycles FOR ALL USING (has_role(auth.uid(), 'super_admin'::app_role) OR has_role(auth.uid(), 'hr'::app_role));
CREATE POLICY "Authenticated users can view active cycles" ON public.review_cycles FOR SELECT TO authenticated USING (status = 'active' OR has_role(auth.uid(), 'super_admin'::app_role) OR has_role(auth.uid(), 'hr'::app_role));

-- Performance Reviews: employees see own, managers see team, HR/admin see all
CREATE POLICY "Employees can view own reviews" ON public.performance_reviews FOR SELECT USING (employee_id = get_employee_id_for_user(auth.uid()));
CREATE POLICY "Employees can update own pending reviews" ON public.performance_reviews FOR UPDATE USING (employee_id = get_employee_id_for_user(auth.uid()) AND status = 'pending_self_review' AND is_locked = false);
CREATE POLICY "Managers can view team reviews" ON public.performance_reviews FOR SELECT USING (has_role(auth.uid(), 'manager'::app_role) AND employee_id IN (SELECT get_managed_employee_ids(auth.uid())));
CREATE POLICY "Managers can update team reviews" ON public.performance_reviews FOR UPDATE USING (has_role(auth.uid(), 'manager'::app_role) AND employee_id IN (SELECT get_managed_employee_ids(auth.uid())));
CREATE POLICY "HR and admins can manage all reviews" ON public.performance_reviews FOR ALL USING (has_role(auth.uid(), 'super_admin'::app_role) OR has_role(auth.uid(), 'hr'::app_role));

-- Review Criteria Ratings: same pattern
CREATE POLICY "Users can view own criteria ratings" ON public.review_criteria_ratings FOR SELECT USING (EXISTS (SELECT 1 FROM public.performance_reviews pr WHERE pr.id = review_id AND pr.employee_id = get_employee_id_for_user(auth.uid())));
CREATE POLICY "Users can manage own criteria ratings" ON public.review_criteria_ratings FOR ALL USING (EXISTS (SELECT 1 FROM public.performance_reviews pr WHERE pr.id = review_id AND pr.employee_id = get_employee_id_for_user(auth.uid()) AND pr.status = 'pending_self_review'));
CREATE POLICY "Managers can manage team criteria ratings" ON public.review_criteria_ratings FOR ALL USING (has_role(auth.uid(), 'manager'::app_role) AND EXISTS (SELECT 1 FROM public.performance_reviews pr WHERE pr.id = review_id AND pr.employee_id IN (SELECT get_managed_employee_ids(auth.uid()))));
CREATE POLICY "HR and admins can manage all criteria ratings" ON public.review_criteria_ratings FOR ALL USING (has_role(auth.uid(), 'super_admin'::app_role) OR has_role(auth.uid(), 'hr'::app_role));

-- Self Assessments: employees manage own, others view
CREATE POLICY "Employees can manage own self assessments" ON public.self_assessments FOR ALL USING (EXISTS (SELECT 1 FROM public.performance_reviews pr WHERE pr.id = review_id AND pr.employee_id = get_employee_id_for_user(auth.uid())));
CREATE POLICY "Managers can view team self assessments" ON public.self_assessments FOR SELECT USING (has_role(auth.uid(), 'manager'::app_role) AND EXISTS (SELECT 1 FROM public.performance_reviews pr WHERE pr.id = review_id AND pr.employee_id IN (SELECT get_managed_employee_ids(auth.uid()))));
CREATE POLICY "HR and admins can manage all self assessments" ON public.self_assessments FOR ALL USING (has_role(auth.uid(), 'super_admin'::app_role) OR has_role(auth.uid(), 'hr'::app_role));

-- Peer Feedback: reviewer can manage own, subject can view, HR can manage all
CREATE POLICY "Reviewers can manage own peer feedback" ON public.peer_feedback FOR ALL USING (reviewer_employee_id = get_employee_id_for_user(auth.uid()));
CREATE POLICY "Employees can view feedback on own reviews" ON public.peer_feedback FOR SELECT USING (EXISTS (SELECT 1 FROM public.performance_reviews pr WHERE pr.id = review_id AND pr.employee_id = get_employee_id_for_user(auth.uid()) AND pr.is_locked = true));
CREATE POLICY "Managers can view team peer feedback" ON public.peer_feedback FOR SELECT USING (has_role(auth.uid(), 'manager'::app_role) AND EXISTS (SELECT 1 FROM public.performance_reviews pr WHERE pr.id = review_id AND pr.employee_id IN (SELECT get_managed_employee_ids(auth.uid()))));
CREATE POLICY "HR and admins can manage all peer feedback" ON public.peer_feedback FOR ALL USING (has_role(auth.uid(), 'super_admin'::app_role) OR has_role(auth.uid(), 'hr'::app_role));
