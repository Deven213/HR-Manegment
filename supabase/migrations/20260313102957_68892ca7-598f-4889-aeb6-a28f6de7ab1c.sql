
-- Timesheets table (monthly submission)
CREATE TABLE public.timesheets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  month TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft',
  submitted_at TIMESTAMP WITH TIME ZONE,
  reviewed_by UUID,
  reviewed_at TIMESTAMP WITH TIME ZONE,
  review_comment TEXT,
  total_hours NUMERIC NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(employee_id, month)
);

-- Timesheet entries (daily entries)
CREATE TABLE public.timesheet_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  timesheet_id UUID NOT NULL REFERENCES public.timesheets(id) ON DELETE CASCADE,
  employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  project_id UUID REFERENCES public.projects(id),
  task_description TEXT NOT NULL,
  hours_worked NUMERIC NOT NULL DEFAULT 0,
  work_type TEXT NOT NULL DEFAULT 'development',
  comments TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- RLS for timesheets
ALTER TABLE public.timesheets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Employees can view own timesheets" ON public.timesheets
  FOR SELECT USING (employee_id = get_employee_id_for_user(auth.uid()));

CREATE POLICY "Employees can manage own draft timesheets" ON public.timesheets
  FOR ALL USING (employee_id = get_employee_id_for_user(auth.uid()) AND status = 'draft');

CREATE POLICY "HR and admins can manage all timesheets" ON public.timesheets
  FOR ALL USING (has_role(auth.uid(), 'super_admin') OR has_role(auth.uid(), 'hr'));

CREATE POLICY "Managers can view team timesheets" ON public.timesheets
  FOR SELECT USING (has_role(auth.uid(), 'manager') AND employee_id IN (SELECT get_managed_employee_ids(auth.uid())));

CREATE POLICY "Managers can update team timesheets" ON public.timesheets
  FOR UPDATE USING (has_role(auth.uid(), 'manager') AND employee_id IN (SELECT get_managed_employee_ids(auth.uid())));

-- RLS for timesheet_entries
ALTER TABLE public.timesheet_entries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Employees can view own entries" ON public.timesheet_entries
  FOR SELECT USING (employee_id = get_employee_id_for_user(auth.uid()));

CREATE POLICY "Employees can manage own entries" ON public.timesheet_entries
  FOR ALL USING (employee_id = get_employee_id_for_user(auth.uid()));

CREATE POLICY "HR and admins can manage all entries" ON public.timesheet_entries
  FOR ALL USING (has_role(auth.uid(), 'super_admin') OR has_role(auth.uid(), 'hr'));

CREATE POLICY "Managers can view team entries" ON public.timesheet_entries
  FOR SELECT USING (has_role(auth.uid(), 'manager') AND employee_id IN (SELECT get_managed_employee_ids(auth.uid())));

-- Triggers for updated_at
CREATE TRIGGER update_timesheets_updated_at BEFORE UPDATE ON public.timesheets
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_timesheet_entries_updated_at BEFORE UPDATE ON public.timesheet_entries
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
