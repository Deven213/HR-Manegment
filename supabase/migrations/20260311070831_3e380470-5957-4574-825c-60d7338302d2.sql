
-- Add workflow columns to leave_requests
ALTER TABLE public.leave_requests 
  ADD COLUMN IF NOT EXISTS total_days integer NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS workflow_stage text NOT NULL DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS current_approver_role text;

-- Create leave_approval_steps table
CREATE TABLE IF NOT EXISTS public.leave_approval_steps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  leave_request_id uuid REFERENCES public.leave_requests(id) ON DELETE CASCADE NOT NULL,
  step_order integer NOT NULL,
  approver_role text NOT NULL,
  approver_id uuid,
  status text NOT NULL DEFAULT 'pending',
  comment text,
  acted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.leave_approval_steps ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view approval steps"
  ON public.leave_approval_steps FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "Service role can manage approval steps"
  ON public.leave_approval_steps FOR ALL
  USING (
    has_role(auth.uid(), 'super_admin'::app_role) 
    OR has_role(auth.uid(), 'hr'::app_role)
    OR has_role(auth.uid(), 'manager'::app_role)
    OR has_role(auth.uid(), 'director'::app_role)
  );

-- Create leave_audit_log table
CREATE TABLE IF NOT EXISTS public.leave_audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  leave_request_id uuid REFERENCES public.leave_requests(id) ON DELETE CASCADE NOT NULL,
  action text NOT NULL,
  actor_id uuid NOT NULL,
  actor_name text,
  actor_role text,
  comment text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.leave_audit_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view audit logs"
  ON public.leave_audit_log FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "Approvers can insert audit logs"
  ON public.leave_audit_log FOR INSERT
  WITH CHECK (
    has_role(auth.uid(), 'super_admin'::app_role)
    OR has_role(auth.uid(), 'hr'::app_role)
    OR has_role(auth.uid(), 'manager'::app_role)
    OR has_role(auth.uid(), 'director'::app_role)
    OR auth.uid() = actor_id
  );
