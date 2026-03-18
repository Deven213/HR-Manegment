
-- Holidays table
CREATE TABLE public.holidays (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  date date NOT NULL,
  holiday_type text NOT NULL DEFAULT 'national',
  description text,
  applicable_location text,
  applicable_department_id uuid REFERENCES public.departments(id) ON DELETE SET NULL,
  year integer NOT NULL DEFAULT (EXTRACT(year FROM CURRENT_DATE))::integer,
  is_active boolean NOT NULL DEFAULT true,
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Index for fast year-based lookups
CREATE INDEX idx_holidays_year_date ON public.holidays(year, date);

-- Enable RLS
ALTER TABLE public.holidays ENABLE ROW LEVEL SECURITY;

-- All authenticated users can view holidays
CREATE POLICY "Authenticated users can view holidays"
  ON public.holidays FOR SELECT TO authenticated
  USING (true);

-- HR and admins can manage holidays
CREATE POLICY "HR and admins can manage holidays"
  ON public.holidays FOR ALL TO public
  USING (has_role(auth.uid(), 'super_admin'::app_role) OR has_role(auth.uid(), 'hr'::app_role));

-- Updated_at trigger
CREATE TRIGGER update_holidays_updated_at
  BEFORE UPDATE ON public.holidays
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
