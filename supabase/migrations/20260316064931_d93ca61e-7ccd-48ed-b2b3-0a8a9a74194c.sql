
-- Create resumes storage bucket
INSERT INTO storage.buckets (id, name, public) VALUES ('resumes', 'resumes', false) ON CONFLICT DO NOTHING;

-- Job Openings table
CREATE TABLE public.job_openings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  department_id UUID REFERENCES public.departments(id),
  description TEXT,
  requirements TEXT,
  skills TEXT[] DEFAULT '{}',
  experience_min INTEGER DEFAULT 0,
  experience_max INTEGER,
  positions INTEGER NOT NULL DEFAULT 1,
  filled_positions INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'open',
  location TEXT,
  employment_type TEXT DEFAULT 'Full-time',
  created_by UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Candidates table
CREATE TABLE public.candidates (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  resume_path TEXT,
  skills TEXT[] DEFAULT '{}',
  experience_years NUMERIC DEFAULT 0,
  current_company TEXT,
  candidate_role TEXT,
  source TEXT DEFAULT 'direct',
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Job Applications table
CREATE TABLE public.job_applications (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  job_opening_id UUID NOT NULL REFERENCES public.job_openings(id) ON DELETE CASCADE,
  candidate_id UUID NOT NULL REFERENCES public.candidates(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'applied',
  match_score NUMERIC DEFAULT 0,
  rejection_reason TEXT,
  offer_date DATE,
  hire_date DATE,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(job_opening_id, candidate_id)
);

-- Interviews table
CREATE TABLE public.interviews (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  job_application_id UUID NOT NULL REFERENCES public.job_applications(id) ON DELETE CASCADE,
  interviewer_id UUID REFERENCES public.employees(id),
  scheduled_at TIMESTAMPTZ NOT NULL,
  duration_minutes INTEGER NOT NULL DEFAULT 60,
  interview_type TEXT NOT NULL DEFAULT 'technical',
  location TEXT,
  status TEXT NOT NULL DEFAULT 'scheduled',
  feedback TEXT,
  rating INTEGER,
  strengths TEXT,
  weaknesses TEXT,
  recommendation TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Interview Questions table
CREATE TABLE public.interview_questions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  job_opening_id UUID NOT NULL REFERENCES public.job_openings(id) ON DELETE CASCADE,
  question TEXT NOT NULL,
  category TEXT DEFAULT 'general',
  difficulty TEXT DEFAULT 'medium',
  expected_answer TEXT,
  generated_by_ai BOOLEAN NOT NULL DEFAULT false,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE public.job_openings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.candidates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interview_questions ENABLE ROW LEVEL SECURITY;

-- job_openings policies
CREATE POLICY "HR and admins can manage job openings" ON public.job_openings FOR ALL TO public
  USING (has_role(auth.uid(), 'super_admin') OR has_role(auth.uid(), 'hr'));
CREATE POLICY "Managers can view job openings" ON public.job_openings FOR SELECT TO public
  USING (has_role(auth.uid(), 'manager'));

-- candidates policies
CREATE POLICY "HR and admins can manage candidates" ON public.candidates FOR ALL TO public
  USING (has_role(auth.uid(), 'super_admin') OR has_role(auth.uid(), 'hr'));
CREATE POLICY "Managers can view candidates" ON public.candidates FOR SELECT TO public
  USING (has_role(auth.uid(), 'manager'));

-- job_applications policies
CREATE POLICY "HR and admins can manage applications" ON public.job_applications FOR ALL TO public
  USING (has_role(auth.uid(), 'super_admin') OR has_role(auth.uid(), 'hr'));
CREATE POLICY "Managers can view applications" ON public.job_applications FOR SELECT TO public
  USING (has_role(auth.uid(), 'manager'));

-- interviews policies
CREATE POLICY "HR and admins can manage interviews" ON public.interviews FOR ALL TO public
  USING (has_role(auth.uid(), 'super_admin') OR has_role(auth.uid(), 'hr'));
CREATE POLICY "Interviewers can manage own interviews" ON public.interviews FOR ALL TO public
  USING (interviewer_id = get_employee_id_for_user(auth.uid()));
CREATE POLICY "Managers can view interviews" ON public.interviews FOR SELECT TO public
  USING (has_role(auth.uid(), 'manager'));

-- interview_questions policies
CREATE POLICY "HR and admins can manage questions" ON public.interview_questions FOR ALL TO public
  USING (has_role(auth.uid(), 'super_admin') OR has_role(auth.uid(), 'hr'));
CREATE POLICY "Authenticated can view questions" ON public.interview_questions FOR SELECT TO authenticated
  USING (true);

-- Storage policy for resumes
CREATE POLICY "HR and admins can manage resumes" ON storage.objects FOR ALL TO public
  USING (bucket_id = 'resumes' AND (has_role(auth.uid(), 'super_admin') OR has_role(auth.uid(), 'hr')))
  WITH CHECK (bucket_id = 'resumes' AND (has_role(auth.uid(), 'super_admin') OR has_role(auth.uid(), 'hr')));

-- Updated_at triggers
CREATE TRIGGER update_job_openings_updated_at BEFORE UPDATE ON public.job_openings
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_candidates_updated_at BEFORE UPDATE ON public.candidates
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_job_applications_updated_at BEFORE UPDATE ON public.job_applications
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_interviews_updated_at BEFORE UPDATE ON public.interviews
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
