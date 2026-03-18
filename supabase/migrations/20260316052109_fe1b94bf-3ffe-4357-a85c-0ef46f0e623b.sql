
-- Review Templates table
CREATE TABLE public.review_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  is_default boolean NOT NULL DEFAULT false,
  self_weight integer NOT NULL DEFAULT 30,
  manager_weight integer NOT NULL DEFAULT 50,
  peer_weight integer NOT NULL DEFAULT 20,
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Review Template Criteria table
CREATE TABLE public.review_template_criteria (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  template_id uuid NOT NULL REFERENCES public.review_templates(id) ON DELETE CASCADE,
  key text NOT NULL,
  label text NOT NULL,
  description text,
  weight integer NOT NULL DEFAULT 1,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(template_id, key)
);

-- Add template_id and weight columns to review_cycles
ALTER TABLE public.review_cycles
  ADD COLUMN template_id uuid REFERENCES public.review_templates(id),
  ADD COLUMN self_weight integer NOT NULL DEFAULT 30,
  ADD COLUMN manager_weight integer NOT NULL DEFAULT 50,
  ADD COLUMN peer_weight integer NOT NULL DEFAULT 20;

-- Enable RLS
ALTER TABLE public.review_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.review_template_criteria ENABLE ROW LEVEL SECURITY;

-- RLS Policies for review_templates
CREATE POLICY "Authenticated users can view templates"
  ON public.review_templates FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "HR and admins can manage templates"
  ON public.review_templates FOR ALL TO public
  USING (has_role(auth.uid(), 'super_admin'::app_role) OR has_role(auth.uid(), 'hr'::app_role));

-- RLS Policies for review_template_criteria
CREATE POLICY "Authenticated users can view template criteria"
  ON public.review_template_criteria FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "HR and admins can manage template criteria"
  ON public.review_template_criteria FOR ALL TO public
  USING (has_role(auth.uid(), 'super_admin'::app_role) OR has_role(auth.uid(), 'hr'::app_role));

-- Updated_at trigger
CREATE TRIGGER update_review_templates_updated_at
  BEFORE UPDATE ON public.review_templates
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
