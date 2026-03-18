
-- Assign employees to Manager (Sophia Martinez: 576e9aee-6262-4742-85c6-886ce0ce3117)
UPDATE public.employees SET manager_id = '576e9aee-6262-4742-85c6-886ce0ce3117' 
WHERE id IN (
  '68ec4410-3942-445c-a25f-e53418145e47',  -- James Wilson (employee)
  'bdc7ec07-2a57-44fa-b0c4-be0707e45a21',  -- Sneha Mehta (employee)
  '1cc3e1e9-e6ab-4318-919d-2595368d4fc9',  -- Isabella Lee
  '3b92e27d-9fcf-4b33-9c19-bad5982c4f0d',  -- Ethan Garcia
  'cad5027c-7fde-493b-8294-0dd88e701631'   -- Ava Thomas
);

-- Fix the existing stale leave request that has status=approved but workflow_stage=pending
UPDATE public.leave_requests 
SET workflow_stage = 'approved', current_approver_role = NULL 
WHERE status = 'approved' AND workflow_stage = 'pending';
