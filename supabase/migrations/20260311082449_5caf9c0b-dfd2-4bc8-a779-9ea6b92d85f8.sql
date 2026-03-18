
-- Fix old seed data leaves that have no approval steps and broken workflow state
-- Reset the old leave 297734d4 (Sneha Mehta sick leave) that has no approval steps
UPDATE public.leave_requests 
SET workflow_stage = 'pending_manager', 
    current_approver_role = 'manager',
    total_days = (EXTRACT(DAY FROM (end_date::timestamp - start_date::timestamp)) + 1)::integer
WHERE id = '297734d4-f677-41d9-9bd1-3bb4ac036f53' 
  AND status = 'pending' 
  AND current_approver_role IS NULL;

-- Create missing approval steps for that leave
INSERT INTO public.leave_approval_steps (leave_request_id, step_order, approver_role, status)
SELECT '297734d4-f677-41d9-9bd1-3bb4ac036f53', 1, 'manager', 'pending'
WHERE NOT EXISTS (
  SELECT 1 FROM public.leave_approval_steps WHERE leave_request_id = '297734d4-f677-41d9-9bd1-3bb4ac036f53'
);

-- Fix workflow_stage for old approved/rejected leaves that still show "pending" stage
UPDATE public.leave_requests SET workflow_stage = status, current_approver_role = NULL
WHERE status IN ('approved', 'rejected') AND workflow_stage = 'pending';
