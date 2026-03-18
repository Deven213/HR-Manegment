
-- Allow system/edge functions to insert notifications (needed for workflow notifications)
CREATE POLICY "System can insert notifications"
  ON public.notifications FOR INSERT
  WITH CHECK (true);
