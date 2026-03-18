-- Create a security definer function to get employee_id for a user_id without RLS
CREATE OR REPLACE FUNCTION public.get_employee_id_for_user(_user_id uuid)
RETURNS uuid
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT id FROM public.employees WHERE user_id = _user_id LIMIT 1
$$;

-- Create a function to get employee IDs managed by a user
CREATE OR REPLACE FUNCTION public.get_managed_employee_ids(_user_id uuid)
RETURNS SETOF uuid
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT id FROM public.employees WHERE manager_id = (
    SELECT id FROM public.employees WHERE user_id = _user_id LIMIT 1
  )
$$;

-- Drop all existing employees policies
DROP POLICY IF EXISTS "Employees can view own record" ON public.employees;
DROP POLICY IF EXISTS "HR and admins can manage employees" ON public.employees;
DROP POLICY IF EXISTS "HR and admins can view all employees" ON public.employees;
DROP POLICY IF EXISTS "Managers can view team members" ON public.employees;

-- Recreate without recursion
CREATE POLICY "Employees can view own record" ON public.employees
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "HR and admins can view all employees" ON public.employees
  FOR SELECT USING (public.has_role(auth.uid(), 'super_admin') OR public.has_role(auth.uid(), 'hr'));

CREATE POLICY "HR and admins can manage employees" ON public.employees
  FOR ALL USING (public.has_role(auth.uid(), 'super_admin') OR public.has_role(auth.uid(), 'hr'));

CREATE POLICY "Managers can view team members" ON public.employees
  FOR SELECT USING (
    public.has_role(auth.uid(), 'manager') 
    AND id IN (SELECT public.get_managed_employee_ids(auth.uid()))
  );

-- Fix assets policies that reference employees
DROP POLICY IF EXISTS "Employees can view own assets" ON public.assets;
CREATE POLICY "Employees can view own assets" ON public.assets
  FOR SELECT USING (assigned_to = public.get_employee_id_for_user(auth.uid()));

-- Fix leave_requests policies
DROP POLICY IF EXISTS "Employees can view own leaves" ON public.leave_requests;
DROP POLICY IF EXISTS "Employees can create own leaves" ON public.leave_requests;
DROP POLICY IF EXISTS "Managers can view team leaves" ON public.leave_requests;
DROP POLICY IF EXISTS "Managers can update team leaves" ON public.leave_requests;

CREATE POLICY "Employees can view own leaves" ON public.leave_requests
  FOR SELECT USING (employee_id = public.get_employee_id_for_user(auth.uid()));

CREATE POLICY "Employees can create own leaves" ON public.leave_requests
  FOR INSERT WITH CHECK (employee_id = public.get_employee_id_for_user(auth.uid()));

CREATE POLICY "Managers can view team leaves" ON public.leave_requests
  FOR SELECT USING (
    public.has_role(auth.uid(), 'manager')
    AND employee_id IN (SELECT public.get_managed_employee_ids(auth.uid()))
  );

CREATE POLICY "Managers can update team leaves" ON public.leave_requests
  FOR UPDATE USING (
    public.has_role(auth.uid(), 'manager')
    AND employee_id IN (SELECT public.get_managed_employee_ids(auth.uid()))
  );

-- Fix payroll_records policies
DROP POLICY IF EXISTS "Employees can view own payroll" ON public.payroll_records;
CREATE POLICY "Employees can view own payroll" ON public.payroll_records
  FOR SELECT USING (employee_id = public.get_employee_id_for_user(auth.uid()));

-- Fix documents policies
DROP POLICY IF EXISTS "Employees can view own documents" ON public.documents;
DROP POLICY IF EXISTS "Employees can upload own documents" ON public.documents;

CREATE POLICY "Employees can view own documents" ON public.documents
  FOR SELECT USING (employee_id = public.get_employee_id_for_user(auth.uid()));

CREATE POLICY "Employees can upload own documents" ON public.documents
  FOR INSERT WITH CHECK (employee_id = public.get_employee_id_for_user(auth.uid()));