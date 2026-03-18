
-- Directors need to view and update leave requests assigned to them
CREATE POLICY "Directors can view leaves pending their approval"
ON public.leave_requests FOR SELECT
TO authenticated
USING (has_role(auth.uid(), 'director'::app_role));

CREATE POLICY "Directors can update leaves pending their approval"
ON public.leave_requests FOR UPDATE
TO authenticated
USING (has_role(auth.uid(), 'director'::app_role));

-- Also let managers view leaves where they are the current approver (not just team)
-- Already covered by the existing manager policies since we now set manager_id
