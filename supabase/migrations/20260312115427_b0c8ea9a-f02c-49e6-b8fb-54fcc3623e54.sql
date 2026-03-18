
-- Attendance table
CREATE TABLE public.attendance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  date date NOT NULL DEFAULT CURRENT_DATE,
  check_in_time timestamptz NOT NULL DEFAULT now(),
  check_out_time timestamptz,
  total_working_hours numeric DEFAULT 0,
  status text NOT NULL DEFAULT 'present',
  leave_deducted boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(employee_id, date)
);

ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;

-- Employees see own attendance
CREATE POLICY "Employees can view own attendance"
ON public.attendance FOR SELECT
USING (employee_id = get_employee_id_for_user(auth.uid()));

-- HR/Admin full access
CREATE POLICY "HR and admins can manage attendance"
ON public.attendance FOR ALL
USING (has_role(auth.uid(), 'super_admin'::app_role) OR has_role(auth.uid(), 'hr'::app_role));

-- Managers can view team attendance
CREATE POLICY "Managers can view team attendance"
ON public.attendance FOR SELECT
USING (has_role(auth.uid(), 'manager'::app_role) AND employee_id IN (SELECT get_managed_employee_ids(auth.uid())));

-- Employees can insert own attendance
CREATE POLICY "Employees can insert own attendance"
ON public.attendance FOR INSERT
WITH CHECK (employee_id = get_employee_id_for_user(auth.uid()));

-- Employees can update own attendance (for check-out)
CREATE POLICY "Employees can update own attendance"
ON public.attendance FOR UPDATE
USING (employee_id = get_employee_id_for_user(auth.uid()));

-- Trigger for updated_at
CREATE TRIGGER update_attendance_updated_at
BEFORE UPDATE ON public.attendance
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
