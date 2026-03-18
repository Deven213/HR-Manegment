
-- Company Events table
CREATE TABLE public.company_events (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  event_type TEXT NOT NULL DEFAULT 'announcement',
  event_date DATE NOT NULL,
  event_time TIME,
  participants_type TEXT NOT NULL DEFAULT 'all',
  department_ids UUID[] DEFAULT '{}',
  created_by UUID NOT NULL,
  is_welcome_event BOOLEAN NOT NULL DEFAULT false,
  welcome_employee_id UUID REFERENCES public.employees(id),
  status TEXT NOT NULL DEFAULT 'upcoming',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Event Greetings table (for welcome events)
CREATE TABLE public.event_greetings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  event_id UUID NOT NULL REFERENCES public.company_events(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  author_name TEXT,
  message TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.company_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_greetings ENABLE ROW LEVEL SECURITY;

-- RLS for company_events
CREATE POLICY "Authenticated users can view events" ON public.company_events
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "HR and admins can manage events" ON public.company_events
  FOR ALL USING (has_role(auth.uid(), 'super_admin'::app_role) OR has_role(auth.uid(), 'hr'::app_role));

-- RLS for event_greetings
CREATE POLICY "Authenticated users can view greetings" ON public.event_greetings
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Authenticated users can post greetings" ON public.event_greetings
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own greetings" ON public.event_greetings
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "HR and admins can manage greetings" ON public.event_greetings
  FOR ALL USING (has_role(auth.uid(), 'super_admin'::app_role) OR has_role(auth.uid(), 'hr'::app_role));

-- Updated_at trigger
CREATE TRIGGER update_company_events_updated_at
  BEFORE UPDATE ON public.company_events
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
