
-- Employee Goals table for tracking individual goals/KPIs
CREATE TABLE public.employee_goals (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL DEFAULT 'task',
  target_value INTEGER NOT NULL DEFAULT 100,
  current_value INTEGER NOT NULL DEFAULT 0,
  weight INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'in_progress',
  due_date DATE,
  year INTEGER NOT NULL DEFAULT EXTRACT(YEAR FROM CURRENT_DATE)::INTEGER,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Performance summaries for appraisal periods
CREATE TABLE public.performance_summaries (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  year INTEGER NOT NULL,
  overall_score NUMERIC NOT NULL DEFAULT 0,
  task_completion_rate NUMERIC NOT NULL DEFAULT 0,
  goal_completion_rate NUMERIC NOT NULL DEFAULT 0,
  attendance_rate NUMERIC NOT NULL DEFAULT 0,
  comments TEXT,
  status TEXT NOT NULL DEFAULT 'draft',
  reviewed_by UUID,
  reviewed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(employee_id, year)
);

-- RLS for employee_goals
ALTER TABLE public.employee_goals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Employees can view own goals"
  ON public.employee_goals FOR SELECT
  USING (employee_id = get_employee_id_for_user(auth.uid()));

CREATE POLICY "HR and admins can manage all goals"
  ON public.employee_goals FOR ALL
  USING (has_role(auth.uid(), 'super_admin'::app_role) OR has_role(auth.uid(), 'hr'::app_role));

CREATE POLICY "Managers can view team goals"
  ON public.employee_goals FOR SELECT
  USING (has_role(auth.uid(), 'manager'::app_role) AND employee_id IN (SELECT get_managed_employee_ids(auth.uid())));

CREATE POLICY "Managers can manage team goals"
  ON public.employee_goals FOR ALL
  USING (has_role(auth.uid(), 'manager'::app_role) AND employee_id IN (SELECT get_managed_employee_ids(auth.uid())));

-- RLS for performance_summaries
ALTER TABLE public.performance_summaries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Employees can view own summaries"
  ON public.performance_summaries FOR SELECT
  USING (employee_id = get_employee_id_for_user(auth.uid()));

CREATE POLICY "HR and admins can manage all summaries"
  ON public.performance_summaries FOR ALL
  USING (has_role(auth.uid(), 'super_admin'::app_role) OR has_role(auth.uid(), 'hr'::app_role));

CREATE POLICY "Managers can view team summaries"
  ON public.performance_summaries FOR SELECT
  USING (has_role(auth.uid(), 'manager'::app_role) AND employee_id IN (SELECT get_managed_employee_ids(auth.uid())));
