
-- Referrals table
CREATE TABLE public.referrals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  referrer_employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  candidate_id UUID REFERENCES public.candidates(id) ON DELETE SET NULL,
  job_opening_id UUID NOT NULL REFERENCES public.job_openings(id) ON DELETE CASCADE,
  candidate_name TEXT NOT NULL,
  candidate_email TEXT NOT NULL,
  candidate_phone TEXT,
  candidate_skills TEXT[] DEFAULT '{}',
  candidate_experience_years NUMERIC DEFAULT 0,
  resume_path TEXT,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'referred',
  job_application_id UUID REFERENCES public.job_applications(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Referral rewards table
CREATE TABLE public.referral_rewards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  referral_id UUID NOT NULL REFERENCES public.referrals(id) ON DELETE CASCADE,
  referrer_employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  amount NUMERIC NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending',
  approved_by UUID,
  approved_at TIMESTAMPTZ,
  paid_at TIMESTAMPTZ,
  paid_in_payroll_id UUID REFERENCES public.payroll_records(id) ON DELETE SET NULL,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.referrals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referral_rewards ENABLE ROW LEVEL SECURITY;

-- RLS for referrals
CREATE POLICY "Employees can create own referrals"
  ON public.referrals FOR INSERT TO public
  WITH CHECK (referrer_employee_id = get_employee_id_for_user(auth.uid()));

CREATE POLICY "Employees can view own referrals"
  ON public.referrals FOR SELECT TO public
  USING (referrer_employee_id = get_employee_id_for_user(auth.uid()));

CREATE POLICY "Managers can view team referrals"
  ON public.referrals FOR SELECT TO public
  USING (has_role(auth.uid(), 'manager'::app_role) AND referrer_employee_id IN (SELECT get_managed_employee_ids(auth.uid())));

CREATE POLICY "HR and admins can manage all referrals"
  ON public.referrals FOR ALL TO public
  USING (has_role(auth.uid(), 'super_admin'::app_role) OR has_role(auth.uid(), 'hr'::app_role));

-- RLS for referral_rewards
CREATE POLICY "Employees can view own rewards"
  ON public.referral_rewards FOR SELECT TO public
  USING (referrer_employee_id = get_employee_id_for_user(auth.uid()));

CREATE POLICY "HR and admins can manage all rewards"
  ON public.referral_rewards FOR ALL TO public
  USING (has_role(auth.uid(), 'super_admin'::app_role) OR has_role(auth.uid(), 'hr'::app_role));

-- Updated_at triggers
CREATE TRIGGER update_referrals_updated_at
  BEFORE UPDATE ON public.referrals
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_referral_rewards_updated_at
  BEFORE UPDATE ON public.referral_rewards
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
