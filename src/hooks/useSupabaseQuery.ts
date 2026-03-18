import { useQuery, useMutation, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { employeeService } from "@/services/employeeService";
import { leaveService } from "@/services/leaveService";
import { payrollService } from "@/services/payrollService";
import { assetService } from "@/services/assetService";
import { projectService } from "@/services/projectService";
import { taskService } from "@/services/taskService";
import { documentService } from "@/services/documentService";
import { departmentService } from "@/services/departmentService";
import { supabase } from "@/integrations/supabase/client";
import type { PaginatedResponse, PaginationParams } from "@/services/apiClient";
import type {
  Employee,
  LeaveRequest,
  PayrollRecord,
  Asset,
  Project,
  Task,
  Document,
  Department,
  Notification,
  CreateEmployeeForm,
  CreateLeaveForm,
  CreateAssetForm,
} from "@/types";

// ── Generic paginated hook ─────────────────────────────
function usePaginatedQuery<T>(
  key: string,
  fetcher: (params: PaginationParams) => Promise<PaginatedResponse<T>>,
  params: PaginationParams
) {
  return useQuery<PaginatedResponse<T>>({
    queryKey: [key, params],
    queryFn: () => fetcher(params),
    placeholderData: keepPreviousData,
  });
}

// ── Employees ──────────────────────────────────────────
export function useEmployees() {
  // Dashboard-friendly: returns all data (first page large)
  return useQuery<Employee[]>({
    queryKey: ["employees"],
    queryFn: async () => {
      const res = await employeeService.getAll({ page: 1, pageSize: 100 });
      return res.data;
    },
  });
}

export function usePaginatedEmployees(params: PaginationParams) {
  return usePaginatedQuery("employees_paginated", employeeService.getAll, params);
}

export function useCreateEmployee() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (emp: CreateEmployeeForm) => employeeService.create(emp),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["employees"] });
      qc.invalidateQueries({ queryKey: ["employees_paginated"] });
    },
  });
}

// ── Leave Requests ─────────────────────────────────────
export function useLeaveRequests() {
  return useQuery<LeaveRequest[]>({
    queryKey: ["leave_requests"],
    queryFn: async () => {
      const res = await leaveService.getAll({ page: 1, pageSize: 100 });
      return res.data;
    },
  });
}

export function usePaginatedLeaveRequests(params: PaginationParams) {
  return usePaginatedQuery("leave_requests_paginated", leaveService.getAll, params);
}

export function useLeaveRequestDetail(id: string | null) {
  return useQuery<LeaveRequest>({
    queryKey: ["leave_request", id],
    queryFn: () => leaveService.getById(id!),
    enabled: !!id,
  });
}

export function useCreateLeaveRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (req: CreateLeaveForm) => leaveService.create(req),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["leave_requests"] });
      qc.invalidateQueries({ queryKey: ["leave_requests_paginated"] });
      qc.invalidateQueries({ queryKey: ["notifications"] });
    },
  });
}

export function useUpdateLeaveStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      leaveService.update(id, { status } as Partial<LeaveRequest>),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["leave_requests"] });
      qc.invalidateQueries({ queryKey: ["leave_requests_paginated"] });
    },
  });
}

export function useLeaveApprovalAction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, action, comment }: { id: string; action: "approve" | "reject" | "clarification"; comment?: string }) =>
      leaveService.performAction(id, action, comment),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["leave_requests"] });
      qc.invalidateQueries({ queryKey: ["leave_requests_paginated"] });
      qc.invalidateQueries({ queryKey: ["leave_request"] });
      qc.invalidateQueries({ queryKey: ["notifications"] });
    },
  });
}

export function useMarkNotificationRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("notifications")
        .update({ read: true })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["notifications"] }),
  });
}

export function useMarkAllNotificationsRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");
      const { error } = await supabase
        .from("notifications")
        .update({ read: true })
        .eq("user_id", user.id)
        .eq("read", false);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["notifications"] }),
  });
}

// ── Payroll ────────────────────────────────────────────
export function usePayrollRecords() {
  return useQuery<PayrollRecord[]>({
    queryKey: ["payroll_records"],
    queryFn: async () => {
      const res = await payrollService.getAll({ page: 1, pageSize: 100 });
      return res.data;
    },
  });
}

export function usePaginatedPayrollRecords(params: PaginationParams) {
  return usePaginatedQuery("payroll_records_paginated", payrollService.getAll, params);
}

export function useRunPayroll() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (month: string) => payrollService.runPayroll(month),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["payroll_records"] });
      qc.invalidateQueries({ queryKey: ["payroll_records_paginated"] });
      qc.invalidateQueries({ queryKey: ["notifications"] });
    },
  });
}

export function useMarkPayrollPaid() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => payrollService.markAsPaid(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["payroll_records"] });
      qc.invalidateQueries({ queryKey: ["payroll_records_paginated"] });
      qc.invalidateQueries({ queryKey: ["notifications"] });
    },
  });
}

export function useBulkPayAll() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (month?: string) => payrollService.bulkPayAll(month),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["payroll_records"] });
      qc.invalidateQueries({ queryKey: ["payroll_records_paginated"] });
      qc.invalidateQueries({ queryKey: ["notifications"] });
    },
  });
}

export function useUpdatePayrollRecord() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<PayrollRecord> }) =>
      payrollService.update(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["payroll_records"] });
      qc.invalidateQueries({ queryKey: ["payroll_records_paginated"] });
    },
  });
}

export function useUpdateSalaryStructure() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: { employee_id: string; salary?: number; allowance_pct?: number; reason?: string }) =>
      payrollService.updateSalaryStructure(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["employees"] });
      qc.invalidateQueries({ queryKey: ["employees_paginated"] });
      qc.invalidateQueries({ queryKey: ["salary_revisions"] });
    },
  });
}

export function useSalaryRevisions(employee_id?: string) {
  return useQuery({
    queryKey: ["salary_revisions", employee_id],
    queryFn: () => payrollService.getSalaryRevisions(employee_id),
  });
}

// ── Assets ─────────────────────────────────────────────
export function useAssets() {
  return useQuery<Asset[]>({
    queryKey: ["assets"],
    queryFn: async () => {
      const res = await assetService.getAll({ page: 1, pageSize: 100 });
      return res.data;
    },
  });
}

export function usePaginatedAssets(params: PaginationParams) {
  return usePaginatedQuery("assets_paginated", assetService.getAll, params);
}

export function useCreateAsset() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (asset: CreateAssetForm) => assetService.create(asset),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["assets"] });
      qc.invalidateQueries({ queryKey: ["assets_paginated"] });
    },
  });
}

// ── Projects ───────────────────────────────────────────
export function useProjects() {
  return useQuery<Project[]>({
    queryKey: ["projects"],
    queryFn: async () => {
      const res = await projectService.getAll({ page: 1, pageSize: 100 });
      return res.data;
    },
  });
}

export function usePaginatedProjects(params: PaginationParams) {
  return usePaginatedQuery("projects_paginated", projectService.getAll, params);
}

// ── Tasks ──────────────────────────────────────────────
export function useTasks() {
  return useQuery<Task[]>({
    queryKey: ["tasks"],
    queryFn: async () => {
      const res = await taskService.getAll({ page: 1, pageSize: 100 });
      return res.data;
    },
  });
}

export function usePaginatedTasks(params: PaginationParams) {
  return usePaginatedQuery("tasks_paginated", taskService.getAll, params);
}

// ── Documents ──────────────────────────────────────────
export function useDocuments() {
  return useQuery<Document[]>({
    queryKey: ["documents"],
    queryFn: async () => {
      const res = await documentService.getAll({ page: 1, pageSize: 100 });
      return res.data;
    },
  });
}

export function usePaginatedDocuments(params: PaginationParams) {
  return usePaginatedQuery("documents_paginated", documentService.getAll, params);
}

// ── Departments ────────────────────────────────────────
export function useDepartments() {
  return useQuery<Department[]>({
    queryKey: ["departments"],
    queryFn: async () => {
      const res = await departmentService.getAll({ page: 1, pageSize: 100 });
      // Departments endpoint may return plain array or paginated
      if (Array.isArray(res)) return res as unknown as Department[];
      return res.data;
    },
  });
}

// ── Notifications ──────────────────────────────────────
export function useNotifications() {
  return useQuery<Notification[]>({
    queryKey: ["notifications"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("notifications")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
}

// ── Current Employee ───────────────────────────────────
export function useCurrentEmployee() {
  return useQuery<Employee | null>({
    queryKey: ["current_employee"],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return null;
      const { data, error } = await supabase
        .from("employees")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });
}
