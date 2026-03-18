
-- Document templates table
CREATE TABLE public.document_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  type text NOT NULL,
  content_template text NOT NULL,
  description text,
  is_active boolean NOT NULL DEFAULT true,
  created_by uuid,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.document_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "HR and admins can manage templates" ON public.document_templates
  FOR ALL TO public
  USING (has_role(auth.uid(), 'super_admin'::app_role) OR has_role(auth.uid(), 'hr'::app_role));

CREATE POLICY "Authenticated users can view active templates" ON public.document_templates
  FOR SELECT TO authenticated
  USING (is_active = true);

-- Document requests table
CREATE TABLE public.document_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  template_id uuid NOT NULL REFERENCES public.document_templates(id),
  status text NOT NULL DEFAULT 'pending',
  reason text,
  generated_file_path text,
  generated_at timestamp with time zone,
  generated_by uuid,
  rejected_reason text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.document_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Employees can view own requests" ON public.document_requests
  FOR SELECT TO public
  USING (employee_id = get_employee_id_for_user(auth.uid()));

CREATE POLICY "Employees can create own requests" ON public.document_requests
  FOR INSERT TO public
  WITH CHECK (employee_id = get_employee_id_for_user(auth.uid()));

CREATE POLICY "HR and admins can manage all requests" ON public.document_requests
  FOR ALL TO public
  USING (has_role(auth.uid(), 'super_admin'::app_role) OR has_role(auth.uid(), 'hr'::app_role));

-- Seed default templates
INSERT INTO public.document_templates (name, type, content_template, description) VALUES
('Employment Certificate', 'employment_certificate', 'This is to certify that {{employee_name}} (Employee ID: {{employee_id}}) has been employed with our organization since {{joining_date}}. They currently hold the position of {{role}} in the {{department}} department. This certificate is issued upon request for whatever purpose it may serve.', 'Official certificate confirming employment status'),
('Salary Certificate', 'salary_certificate', 'This is to certify that {{employee_name}} (Employee ID: {{employee_id}}) is employed with our organization as {{role}} in the {{department}} department since {{joining_date}}. Their current monthly salary is {{salary}}. This certificate is issued upon request for whatever purpose it may serve.', 'Certificate confirming salary details'),
('Experience Letter', 'experience_letter', 'This is to certify that {{employee_name}} (Employee ID: {{employee_id}}) was employed with our organization from {{joining_date}} to {{current_date}}. During their tenure, they held the position of {{role}} in the {{department}} department. We wish them all the best in their future endeavors.', 'Letter confirming work experience'),
('Offer Letter Copy', 'offer_letter_copy', 'We are pleased to offer you the position of {{role}} in the {{department}} department. Your employment will commence on {{joining_date}} with a monthly compensation of {{salary}}. This offer is subject to the terms and conditions of our organization.', 'Copy of original offer letter');

-- Updated_at trigger
CREATE TRIGGER update_document_templates_updated_at BEFORE UPDATE ON public.document_templates
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_document_requests_updated_at BEFORE UPDATE ON public.document_requests
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
