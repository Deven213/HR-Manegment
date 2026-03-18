
CREATE TABLE public.salary_revisions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  previous_salary NUMERIC NOT NULL DEFAULT 0,
  new_salary NUMERIC NOT NULL DEFAULT 0,
  previous_allowance_pct NUMERIC NOT NULL DEFAULT 10,
  new_allowance_pct NUMERIC NOT NULL DEFAULT 10,
  reason TEXT,
  effective_date DATE NOT NULL DEFAULT CURRENT_DATE,
  revised_by UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.salary_revisions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "HR and admins can manage salary revisions" ON public.salary_revisions
  FOR ALL TO public
  USING (has_role(auth.uid(), 'super_admin'::app_role) OR has_role(auth.uid(), 'hr'::app_role));

CREATE POLICY "Employees can view own salary revisions" ON public.salary_revisions
  FOR SELECT TO public
  USING (employee_id = get_employee_id_for_user(auth.uid()));

-- Add allowance_pct to employees for custom salary structure
ALTER TABLE public.employees ADD COLUMN IF NOT EXISTS allowance_pct NUMERIC NOT NULL DEFAULT 10;
