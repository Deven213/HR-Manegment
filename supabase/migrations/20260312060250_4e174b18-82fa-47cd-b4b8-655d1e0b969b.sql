
CREATE TABLE public.helpdesk_tickets (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  ticket_id TEXT NOT NULL UNIQUE,
  employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  category TEXT NOT NULL,
  subject TEXT NOT NULL,
  description TEXT,
  priority TEXT NOT NULL DEFAULT 'medium',
  status TEXT NOT NULL DEFAULT 'open',
  assigned_to UUID REFERENCES public.employees(id),
  sla_due_at TIMESTAMP WITH TIME ZONE,
  resolved_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE TABLE public.ticket_comments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  ticket_id UUID NOT NULL REFERENCES public.helpdesk_tickets(id) ON DELETE CASCADE,
  author_id UUID NOT NULL,
  author_name TEXT,
  author_role TEXT,
  content TEXT NOT NULL,
  is_internal BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.helpdesk_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ticket_comments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Employees can view own tickets" ON public.helpdesk_tickets
  FOR SELECT USING (employee_id = (SELECT public.get_employee_id_for_user(auth.uid())));

CREATE POLICY "Employees can create own tickets" ON public.helpdesk_tickets
  FOR INSERT WITH CHECK (employee_id = (SELECT public.get_employee_id_for_user(auth.uid())));

CREATE POLICY "HR and admins can manage all tickets" ON public.helpdesk_tickets
  FOR ALL USING (public.has_role(auth.uid(), 'super_admin'::app_role) OR public.has_role(auth.uid(), 'hr'::app_role));

CREATE POLICY "Managers can view team tickets" ON public.helpdesk_tickets
  FOR SELECT USING (
    public.has_role(auth.uid(), 'manager'::app_role) AND 
    employee_id IN (SELECT public.get_managed_employee_ids(auth.uid()))
  );

CREATE POLICY "Users can view comments on accessible tickets" ON public.ticket_comments
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.helpdesk_tickets t 
      WHERE t.id = ticket_comments.ticket_id AND (
        t.employee_id = (SELECT public.get_employee_id_for_user(auth.uid())) OR
        public.has_role(auth.uid(), 'super_admin'::app_role) OR 
        public.has_role(auth.uid(), 'hr'::app_role)
      )
    )
  );

CREATE POLICY "HR and admins can manage comments" ON public.ticket_comments
  FOR ALL USING (public.has_role(auth.uid(), 'super_admin'::app_role) OR public.has_role(auth.uid(), 'hr'::app_role));

CREATE POLICY "Ticket owners can add comments" ON public.ticket_comments
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.helpdesk_tickets t 
      WHERE t.id = ticket_comments.ticket_id AND t.employee_id = (SELECT public.get_employee_id_for_user(auth.uid()))
    )
  );

CREATE TRIGGER update_helpdesk_tickets_updated_at
  BEFORE UPDATE ON public.helpdesk_tickets
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

ALTER PUBLICATION supabase_realtime ADD TABLE public.helpdesk_tickets;
