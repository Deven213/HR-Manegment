import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { payrollService } from "@/services/payrollService";

// ── Bank Details ──────────────────────────────────────
export function useBankDetails(employee_id?: string) {
  return useQuery({
    queryKey: ["bank_details", employee_id],
    queryFn: () => payrollService.getBankDetails(employee_id),
    enabled: !!employee_id,
  });
}

export function useAllBankDetails() {
  return useQuery({
    queryKey: ["all_bank_details"],
    queryFn: () => payrollService.getAllBankDetails(),
  });
}

export function useSaveBankDetails() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: {
      employee_id: string;
      bank_name: string;
      account_number: string;
      ifsc_code: string;
      account_holder_name: string;
    }) => payrollService.saveBankDetails(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["bank_details"] });
      qc.invalidateQueries({ queryKey: ["all_bank_details"] });
      qc.invalidateQueries({ queryKey: ["payroll_audit_logs"] });
    },
  });
}

// ── OTP ───────────────────────────────────────────────
export function useGenerateOTP() {
  return useMutation({
    mutationFn: (purpose: string) => payrollService.generateOTP(purpose),
  });
}

export function useVerifyOTP() {
  return useMutation({
    mutationFn: (otp_code: string) => payrollService.verifyOTP(otp_code),
  });
}

// ── Transactions ──────────────────────────────────────
export function useTransactions(params?: { page?: number; pageSize?: number; status?: string }) {
  return useQuery({
    queryKey: ["payroll_transactions", params],
    queryFn: () => payrollService.getTransactions(params),
    refetchInterval: 10000, // Real-time polling every 10s
  });
}

// ── Pay Now ───────────────────────────────────────────
export function usePayNow() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ payroll_record_id, otp_verified }: { payroll_record_id: string; otp_verified: boolean }) =>
      payrollService.payNow(payroll_record_id, otp_verified),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["payroll_records"] });
      qc.invalidateQueries({ queryKey: ["payroll_records_paginated"] });
      qc.invalidateQueries({ queryKey: ["payroll_transactions"] });
      qc.invalidateQueries({ queryKey: ["payroll_audit_logs"] });
      qc.invalidateQueries({ queryKey: ["payroll_summary"] });
      qc.invalidateQueries({ queryKey: ["notifications"] });
    },
  });
}

export function useBulkTransfer() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ otp_verified, month }: { otp_verified: boolean; month?: string }) =>
      payrollService.bulkTransfer(otp_verified, month),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["payroll_records"] });
      qc.invalidateQueries({ queryKey: ["payroll_records_paginated"] });
      qc.invalidateQueries({ queryKey: ["payroll_transactions"] });
      qc.invalidateQueries({ queryKey: ["payroll_audit_logs"] });
      qc.invalidateQueries({ queryKey: ["payroll_summary"] });
      qc.invalidateQueries({ queryKey: ["notifications"] });
    },
  });
}

// ── Audit Logs ────────────────────────────────────────
export function useAuditLogs(params?: { page?: number; pageSize?: number; entity_type?: string }) {
  return useQuery({
    queryKey: ["payroll_audit_logs", params],
    queryFn: () => payrollService.getAuditLogs(params),
  });
}

// ── Summary ───────────────────────────────────────────
export function usePayrollSummary(month?: string) {
  return useQuery({
    queryKey: ["payroll_summary", month],
    queryFn: () => payrollService.getPayrollSummary(month),
  });
}
