import { supabase } from "@/integrations/supabase/client";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;

export interface ExpenseClaim {
  id: string;
  employee_id: string;
  title: string;
  expense_type: string;
  amount: number;
  expense_date: string;
  description: string | null;
  status: string;
  manager_approved_by: string | null;
  manager_approved_at: string | null;
  manager_comment: string | null;
  hr_approved_by: string | null;
  hr_approved_at: string | null;
  hr_comment: string | null;
  finance_approved_by: string | null;
  finance_approved_at: string | null;
  finance_comment: string | null;
  rejected_by: string | null;
  rejected_at: string | null;
  rejection_reason: string | null;
  reimbursed_in_payroll_id: string | null;
  created_at: string;
  updated_at: string;
  employees?: { name: string; department_id: string | null; departments?: { name: string } | null };
  expense_receipts?: ExpenseReceipt[];
}

export interface ExpenseReceipt {
  id: string;
  expense_claim_id: string;
  file_name: string;
  file_path: string;
  file_size: string | null;
  file_type: string | null;
  uploaded_at: string;
}

export interface ExpenseSummary {
  total_claims: number;
  total_amount: number;
  approved_amount: number;
  pending_count: number;
  reimbursed_amount: number;
  by_type: Array<{ type: string; count: number; amount: number }>;
  by_status: Array<{ status: string; count: number; amount: number }>;
}

async function callExpenses<T>(action: string, method: string, body?: unknown, id?: string, extraParams?: Record<string, string>): Promise<T> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error("Not authenticated");

  const url = new URL(`${SUPABASE_URL}/functions/v1/expenses`);
  url.searchParams.set("action", action);
  if (id) url.searchParams.set("id", id);
  if (extraParams) {
    for (const [k, v] of Object.entries(extraParams)) {
      if (v) url.searchParams.set(k, v);
    }
  }

  const res = await fetch(url.toString(), {
    method,
    headers: {
      Authorization: `Bearer ${session.access_token}`,
      "Content-Type": "application/json",
      apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data as T;
}

export const expenseService = {
  list: (params?: Record<string, string>) =>
    callExpenses<{ data: ExpenseClaim[]; total: number }>("list", "GET", undefined, undefined, params),

  get: (id: string) =>
    callExpenses<ExpenseClaim>("list", "GET", undefined, id),

  create: (body: { title: string; expense_type: string; amount: number; expense_date?: string; description?: string }) =>
    callExpenses<ExpenseClaim>("create", "POST", body),

  update: (id: string, body: Partial<ExpenseClaim>) =>
    callExpenses<ExpenseClaim>("list", "PUT", body, id),

  delete: (id: string) =>
    callExpenses<{ success: boolean }>("list", "DELETE", undefined, id),

  approve: (id: string, comment?: string) =>
    callExpenses<{ success: boolean; status: string }>("approve", "POST", { comment }, id),

  reject: (id: string, reason: string) =>
    callExpenses<{ success: boolean; status: string }>("reject", "POST", { reason }, id),

  reimburse: (id: string) =>
    callExpenses<{ success: boolean; status: string; payroll_record_id: string | null }>("reimburse", "POST", undefined, id),

  uploadReceipt: (expenseId: string, body: { file_name: string; file_path: string; file_size?: string; file_type?: string }) =>
    callExpenses<ExpenseReceipt>("upload-receipt", "POST", body, undefined, { expense_id: expenseId }),

  getSummary: (params?: Record<string, string>) =>
    callExpenses<ExpenseSummary>("summary", "GET", undefined, undefined, params),
};
