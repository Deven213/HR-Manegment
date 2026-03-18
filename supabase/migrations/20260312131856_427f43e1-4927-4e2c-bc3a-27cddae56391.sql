ALTER TABLE public.employees ADD COLUMN IF NOT EXISTS leave_balance integer NOT NULL DEFAULT 16;

-- Set existing employees to 16 (they keep their current balance, this just initializes the new column)
-- New employees will automatically get 16 via the default