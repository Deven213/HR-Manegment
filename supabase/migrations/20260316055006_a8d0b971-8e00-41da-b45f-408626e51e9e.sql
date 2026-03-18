
-- Employee Bank Details
CREATE TABLE public.employee_bank_details (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  bank_name TEXT NOT NULL,
  account_number TEXT NOT NULL,
  ifsc_code TEXT NOT NULL,
  account_holder_name TEXT NOT NULL,
  is_verified BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(employee_id)
);

ALTER TABLE public.employee_bank_details ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Employees can view own bank details" ON public.employee_bank_details
  FOR SELECT USING (employee_id = get_employee_id_for_user(auth.uid()));

CREATE POLICY "HR and admins can manage bank details" ON public.employee_bank_details
  FOR ALL USING (has_role(auth.uid(), 'super_admin'::app_role) OR has_role(auth.uid(), 'hr'::app_role));

-- Payroll Transactions (simulated transfers)
CREATE TABLE public.payroll_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  payroll_record_id UUID NOT NULL REFERENCES public.payroll_records(id) ON DELETE CASCADE,
  employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  amount NUMERIC NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending',
  transaction_ref TEXT,
  initiated_by UUID NOT NULL,
  otp_verified BOOLEAN NOT NULL DEFAULT false,
  bank_name TEXT,
  account_number_masked TEXT,
  failure_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.payroll_transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Employees can view own transactions" ON public.payroll_transactions
  FOR SELECT USING (employee_id = get_employee_id_for_user(auth.uid()));

CREATE POLICY "HR and admins can manage transactions" ON public.payroll_transactions
  FOR ALL USING (has_role(auth.uid(), 'super_admin'::app_role) OR has_role(auth.uid(), 'hr'::app_role));

-- Payroll Audit Logs
CREATE TABLE public.payroll_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id UUID,
  actor_id UUID NOT NULL,
  actor_name TEXT,
  actor_role TEXT,
  details JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.payroll_audit_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "HR and admins can view audit logs" ON public.payroll_audit_logs
  FOR SELECT USING (has_role(auth.uid(), 'super_admin'::app_role) OR has_role(auth.uid(), 'hr'::app_role));

CREATE POLICY "Service can insert audit logs" ON public.payroll_audit_logs
  FOR INSERT WITH CHECK (true);

-- OTP Storage
CREATE TABLE public.payroll_otp (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  otp_code TEXT NOT NULL,
  purpose TEXT NOT NULL DEFAULT 'payment',
  expires_at TIMESTAMPTZ NOT NULL,
  used BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.payroll_otp ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own OTPs" ON public.payroll_otp
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Service can manage OTPs" ON public.payroll_otp
  FOR ALL USING (has_role(auth.uid(), 'super_admin'::app_role) OR has_role(auth.uid(), 'hr'::app_role));

-- Add realtime for transactions
ALTER PUBLICATION supabase_realtime ADD TABLE public.payroll_transactions;
