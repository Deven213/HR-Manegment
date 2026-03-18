import { createApiService } from "./apiClient";
import { supabase } from "@/integrations/supabase/client";
import type { PayrollRecord } from "@/types";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;

const base = createApiService<PayrollRecord>("payroll");

async function callPayroll(action: string, method: string, body?: unknown, id?: string, extraParams?: Record<string, string>) {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error("Not authenticated");

  const url = new URL(`${SUPABASE_URL}/functions/v1/payroll`);
  url.searchParams.set("action", action);
  if (id) url.searchParams.set("id", id);
  if (extraParams) {
    for (const [k, v] of Object.entries(extraParams)) {
      url.searchParams.set(k, v);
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
  return data;
}

async function runPayroll(month: string): Promise<{ message: string; records: PayrollRecord[] }> {
  return callPayroll("run", "POST", { month });
}

async function markAsPaid(id: string): Promise<PayrollRecord> {
  return callPayroll("pay", "POST", undefined, id);
}

async function bulkPayAll(month?: string): Promise<{ message: string; count: number }> {
  return callPayroll("bulk-pay", "POST", { month });
}

async function updateSalaryStructure(data: {
  employee_id: string;
  salary?: number;
  allowance_pct?: number;
  reason?: string;
}): Promise<{ success: boolean; message: string }> {
  return callPayroll("update-salary", "POST", data);
}

async function getSalaryRevisionsGet(employee_id?: string) {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error("Not authenticated");

  const url = new URL(`${SUPABASE_URL}/functions/v1/payroll`);
  url.searchParams.set("action", "salary-revisions");
  if (employee_id) url.searchParams.set("employee_id", employee_id);

  const res = await fetch(url.toString(), {
    method: "GET",
    headers: {
      Authorization: `Bearer ${session.access_token}`,
      "Content-Type": "application/json",
      apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
    },
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}

// ── New endpoints ──────────────────────────────────────

async function generateOTP(purpose: string = "payment") {
  return callPayroll("generate-otp", "POST", { purpose });
}

async function verifyOTP(otp_code: string) {
  return callPayroll("verify-otp", "POST", { otp_code });
}

async function payNow(payroll_record_id: string, otp_verified: boolean) {
  return callPayroll("pay-now", "POST", { payroll_record_id, otp_verified });
}

async function bulkTransfer(otp_verified: boolean, month?: string) {
  return callPayroll("bulk-transfer", "POST", { otp_verified, month });
}

async function saveBankDetails(data: {
  employee_id: string;
  bank_name: string;
  account_number: string;
  ifsc_code: string;
  account_holder_name: string;
}) {
  return callPayroll("save-bank-details", "POST", data);
}

async function getBankDetails(employee_id?: string) {
  return callPayroll("bank-details", "GET", undefined, undefined, {
    ...(employee_id ? { employee_id } : {}),
  });
}

async function getAllBankDetails() {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error("Not authenticated");

  const url = new URL(`${SUPABASE_URL}/functions/v1/payroll`);
  url.searchParams.set("action", "bank-details");

  const res = await fetch(url.toString(), {
    method: "GET",
    headers: {
      Authorization: `Bearer ${session.access_token}`,
      "Content-Type": "application/json",
      apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
    },
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}

async function getTransactions(params?: { page?: number; pageSize?: number; status?: string }) {
  const extra: Record<string, string> = {};
  if (params?.page) extra.page = String(params.page);
  if (params?.pageSize) extra.page_size = String(params.pageSize);
  if (params?.status) extra.status = params.status;
  return callPayroll("transactions", "GET", undefined, undefined, extra);
}

async function getAuditLogs(params?: { page?: number; pageSize?: number; entity_type?: string }) {
  const extra: Record<string, string> = {};
  if (params?.page) extra.page = String(params.page);
  if (params?.pageSize) extra.page_size = String(params.pageSize);
  if (params?.entity_type) extra.entity_type = params.entity_type;
  return callPayroll("audit-logs", "GET", undefined, undefined, extra);
}

async function getPayrollSummary(month?: string) {
  const extra: Record<string, string> = {};
  if (month) extra.month = month;
  return callPayroll("summary", "GET", undefined, undefined, extra);
}

export const payrollService = {
  ...base,
  runPayroll,
  markAsPaid,
  bulkPayAll,
  updateSalaryStructure,
  getSalaryRevisions: getSalaryRevisionsGet,
  generateOTP,
  verifyOTP,
  payNow,
  bulkTransfer,
  saveBankDetails,
  getBankDetails,
  getAllBankDetails,
  getTransactions,
  getAuditLogs,
  getPayrollSummary,
};
