
-- LMS Tables

-- Courses
CREATE TABLE public.courses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  department_id uuid REFERENCES public.departments(id),
  skill_category text NOT NULL DEFAULT 'general',
  difficulty_level text NOT NULL DEFAULT 'beginner',
  duration_hours numeric NOT NULL DEFAULT 1,
  instructor text,
  thumbnail_url text,
  is_published boolean NOT NULL DEFAULT false,
  is_mandatory boolean NOT NULL DEFAULT false,
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Course Modules
CREATE TABLE public.course_modules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id uuid NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Course Lessons
CREATE TABLE public.course_lessons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  module_id uuid NOT NULL REFERENCES public.course_modules(id) ON DELETE CASCADE,
  title text NOT NULL,
  content_type text NOT NULL DEFAULT 'reading',
  content_url text,
  content_text text,
  duration_minutes integer NOT NULL DEFAULT 10,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Course Assignments (assign courses to employees)
CREATE TABLE public.course_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id uuid NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  employee_id uuid NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  assigned_by uuid NOT NULL,
  due_date date,
  status text NOT NULL DEFAULT 'assigned',
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(course_id, employee_id)
);

-- Lesson Progress (track per-lesson completion)
CREATE TABLE public.lesson_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lesson_id uuid NOT NULL REFERENCES public.course_lessons(id) ON DELETE CASCADE,
  employee_id uuid NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'not_started',
  started_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(lesson_id, employee_id)
);

-- Course Certificates
CREATE TABLE public.course_certificates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id uuid NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  employee_id uuid NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  certificate_number text NOT NULL,
  issued_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(course_id, employee_id)
);

-- Employee Skills (updated on course completion)
CREATE TABLE public.employee_skills (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  skill_name text NOT NULL,
  proficiency_level text NOT NULL DEFAULT 'beginner',
  acquired_from_course_id uuid REFERENCES public.courses(id),
  acquired_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(employee_id, skill_name)
);

-- Enable RLS
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.course_modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.course_lessons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.course_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lesson_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.course_certificates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employee_skills ENABLE ROW LEVEL SECURITY;

-- RLS Policies: courses
CREATE POLICY "Authenticated can view published courses" ON public.courses FOR SELECT TO authenticated USING (is_published = true);
CREATE POLICY "HR and admins can manage courses" ON public.courses FOR ALL USING (has_role(auth.uid(), 'super_admin') OR has_role(auth.uid(), 'hr'));

-- RLS Policies: course_modules
CREATE POLICY "Authenticated can view modules" ON public.course_modules FOR SELECT TO authenticated USING (true);
CREATE POLICY "HR and admins can manage modules" ON public.course_modules FOR ALL USING (has_role(auth.uid(), 'super_admin') OR has_role(auth.uid(), 'hr'));

-- RLS Policies: course_lessons
CREATE POLICY "Authenticated can view lessons" ON public.course_lessons FOR SELECT TO authenticated USING (true);
CREATE POLICY "HR and admins can manage lessons" ON public.course_lessons FOR ALL USING (has_role(auth.uid(), 'super_admin') OR has_role(auth.uid(), 'hr'));

-- RLS Policies: course_assignments
CREATE POLICY "Employees can view own assignments" ON public.course_assignments FOR SELECT USING (employee_id = get_employee_id_for_user(auth.uid()));
CREATE POLICY "HR and admins can manage assignments" ON public.course_assignments FOR ALL USING (has_role(auth.uid(), 'super_admin') OR has_role(auth.uid(), 'hr'));
CREATE POLICY "Managers can manage team assignments" ON public.course_assignments FOR ALL USING (has_role(auth.uid(), 'manager') AND employee_id IN (SELECT get_managed_employee_ids(auth.uid())));
CREATE POLICY "Managers can view team assignments" ON public.course_assignments FOR SELECT USING (has_role(auth.uid(), 'manager') AND employee_id IN (SELECT get_managed_employee_ids(auth.uid())));

-- RLS Policies: lesson_progress
CREATE POLICY "Employees can manage own progress" ON public.lesson_progress FOR ALL USING (employee_id = get_employee_id_for_user(auth.uid()));
CREATE POLICY "HR and admins can view all progress" ON public.lesson_progress FOR SELECT USING (has_role(auth.uid(), 'super_admin') OR has_role(auth.uid(), 'hr'));
CREATE POLICY "Managers can view team progress" ON public.lesson_progress FOR SELECT USING (has_role(auth.uid(), 'manager') AND employee_id IN (SELECT get_managed_employee_ids(auth.uid())));

-- RLS Policies: course_certificates
CREATE POLICY "Employees can view own certificates" ON public.course_certificates FOR SELECT USING (employee_id = get_employee_id_for_user(auth.uid()));
CREATE POLICY "HR and admins can manage certificates" ON public.course_certificates FOR ALL USING (has_role(auth.uid(), 'super_admin') OR has_role(auth.uid(), 'hr'));

-- RLS Policies: employee_skills
CREATE POLICY "Employees can view own skills" ON public.employee_skills FOR SELECT USING (employee_id = get_employee_id_for_user(auth.uid()));
CREATE POLICY "HR and admins can manage skills" ON public.employee_skills FOR ALL USING (has_role(auth.uid(), 'super_admin') OR has_role(auth.uid(), 'hr'));
CREATE POLICY "Managers can view team skills" ON public.employee_skills FOR SELECT USING (has_role(auth.uid(), 'manager') AND employee_id IN (SELECT get_managed_employee_ids(auth.uid())));

-- Updated_at triggers
CREATE TRIGGER update_courses_updated_at BEFORE UPDATE ON public.courses FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_course_modules_updated_at BEFORE UPDATE ON public.course_modules FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_course_lessons_updated_at BEFORE UPDATE ON public.course_lessons FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_course_assignments_updated_at BEFORE UPDATE ON public.course_assignments FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Storage bucket for training materials
INSERT INTO storage.buckets (id, name, public) VALUES ('training-materials', 'training-materials', false);

-- Storage RLS
CREATE POLICY "Authenticated can read training materials" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'training-materials');
CREATE POLICY "HR can upload training materials" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'training-materials' AND (has_role(auth.uid(), 'super_admin') OR has_role(auth.uid(), 'hr')));
CREATE POLICY "HR can delete training materials" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'training-materials' AND (has_role(auth.uid(), 'super_admin') OR has_role(auth.uid(), 'hr')));
