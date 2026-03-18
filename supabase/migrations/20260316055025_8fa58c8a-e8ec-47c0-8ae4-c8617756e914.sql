
-- Fix the overly permissive INSERT policy on payroll_audit_logs
DROP POLICY "Service can insert audit logs" ON public.payroll_audit_logs;

CREATE POLICY "Authenticated users can insert audit logs" ON public.payroll_audit_logs
  FOR INSERT WITH CHECK (auth.uid() = actor_id);
