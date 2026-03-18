
-- Expense claims table
CREATE TABLE public.expense_claims (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  expense_type TEXT NOT NULL DEFAULT 'other',
  amount NUMERIC NOT NULL DEFAULT 0,
  expense_date DATE NOT NULL DEFAULT CURRENT_DATE,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'submitted',
  manager_approved_by UUID,
  manager_approved_at TIMESTAMPTZ,
  manager_comment TEXT,
  hr_approved_by UUID,
  hr_approved_at TIMESTAMPTZ,
  hr_comment TEXT,
  finance_approved_by UUID,
  finance_approved_at TIMESTAMPTZ,
  finance_comment TEXT,
  rejected_by UUID,
  rejected_at TIMESTAMPTZ,
  rejection_reason TEXT,
  reimbursed_in_payroll_id UUID REFERENCES public.payroll_records(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Expense receipts table
CREATE TABLE public.expense_receipts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  expense_claim_id UUID NOT NULL REFERENCES public.expense_claims(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  file_path TEXT NOT NULL,
  file_size TEXT,
  file_type TEXT,
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.expense_claims ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expense_receipts ENABLE ROW LEVEL SECURITY;

-- RLS for expense_claims
CREATE POLICY "Employees can view own expenses"
  ON public.expense_claims FOR SELECT
  USING (employee_id = get_employee_id_for_user(auth.uid()));

CREATE POLICY "Employees can create own expenses"
  ON public.expense_claims FOR INSERT
  WITH CHECK (employee_id = get_employee_id_for_user(auth.uid()));

CREATE POLICY "HR and admins can manage all expenses"
  ON public.expense_claims FOR ALL
  USING (has_role(auth.uid(), 'super_admin'::app_role) OR has_role(auth.uid(), 'hr'::app_role));

CREATE POLICY "Managers can view team expenses"
  ON public.expense_claims FOR SELECT
  USING (has_role(auth.uid(), 'manager'::app_role) AND employee_id IN (SELECT get_managed_employee_ids(auth.uid())));

CREATE POLICY "Managers can update team expenses"
  ON public.expense_claims FOR UPDATE
  USING (has_role(auth.uid(), 'manager'::app_role) AND employee_id IN (SELECT get_managed_employee_ids(auth.uid())));

-- RLS for expense_receipts
CREATE POLICY "Employees can view own receipts"
  ON public.expense_receipts FOR SELECT
  USING (expense_claim_id IN (SELECT id FROM public.expense_claims WHERE employee_id = get_employee_id_for_user(auth.uid())));

CREATE POLICY "Employees can upload own receipts"
  ON public.expense_receipts FOR INSERT
  WITH CHECK (expense_claim_id IN (SELECT id FROM public.expense_claims WHERE employee_id = get_employee_id_for_user(auth.uid())));

CREATE POLICY "HR and admins can manage all receipts"
  ON public.expense_receipts FOR ALL
  USING (has_role(auth.uid(), 'super_admin'::app_role) OR has_role(auth.uid(), 'hr'::app_role));

CREATE POLICY "Managers can view team receipts"
  ON public.expense_receipts FOR SELECT
  USING (expense_claim_id IN (
    SELECT id FROM public.expense_claims WHERE has_role(auth.uid(), 'manager'::app_role) AND employee_id IN (SELECT get_managed_employee_ids(auth.uid()))
  ));

-- Storage bucket for expense receipts
INSERT INTO storage.buckets (id, name, public) VALUES ('expense-receipts', 'expense-receipts', false);

CREATE POLICY "Employees can upload expense receipts"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'expense-receipts');

CREATE POLICY "Authenticated can view expense receipts"
  ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'expense-receipts');

-- Updated at trigger
CREATE TRIGGER update_expense_claims_updated_at
  BEFORE UPDATE ON public.expense_claims
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
