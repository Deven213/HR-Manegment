-- Add leave_deductions column to payroll_records
ALTER TABLE public.payroll_records 
ADD COLUMN IF NOT EXISTS leave_deductions numeric NOT NULL DEFAULT 0;

-- Add allowed_leaves_per_month column to employees for leave policy
ALTER TABLE public.employees 
ADD COLUMN IF NOT EXISTS allowed_leaves_per_month integer NOT NULL DEFAULT 2;