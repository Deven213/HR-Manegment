import type { Tables } from "@/integrations/supabase/types";

// ── Auth & User Types ──────────────────────────────────
export type UserRole = "super_admin" | "hr" | "manager" | "employee" | "director";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar?: string;
  department?: string;
}

export interface AuthContextType {
  user: AuthUser | null;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => void;
  isAuthenticated: boolean;
  loading: boolean;
}

// ── Domain Types (from Supabase with joins) ────────────
export type Employee = Tables<"employees"> & {
  departments?: { name: string } | null;
};

export interface ApprovalStep {
  id: string;
  leave_request_id: string;
  step_order: number;
  approver_role: string;
  approver_id: string | null;
  status: string;
  comment: string | null;
  acted_at: string | null;
  created_at: string;
}

export interface AuditLogEntry {
  id: string;
  leave_request_id: string;
  action: string;
  actor_id: string;
  actor_name: string | null;
  actor_role: string | null;
  comment: string | null;
  created_at: string;
}

export type LeaveRequest = Tables<"leave_requests"> & {
  employees?: { name: string } | null;
  approval_steps?: ApprovalStep[];
  audit_log?: AuditLogEntry[];
  total_days?: number;
  workflow_stage?: string;
  current_approver_role?: string | null;
};

export type PayrollRecord = Tables<"payroll_records"> & {
  employees?: { name: string } | null;
  leave_deductions?: number;
};

export type Asset = Tables<"assets"> & {
  employees?: { name: string } | null;
};

export type Project = Tables<"projects">;

export type Task = Tables<"tasks"> & {
  projects?: { name: string } | null;
  employees?: { name: string } | null;
};

export type Document = Tables<"documents"> & {
  employees?: { name: string } | null;
};

export type Department = Tables<"departments">;

export type Notification = Tables<"notifications">;

// ── Form Types ─────────────────────────────────────────
export interface CreateEmployeeForm {
  name: string;
  email: string;
  employee_id: string;
  phone?: string;
  department_id?: string;
  role?: string;
  employment_type?: string;
  salary?: number;
}

export interface CreateLeaveForm {
  employee_id: string;
  type: string;
  start_date: string;
  end_date: string;
  reason?: string;
}

export interface CreateAssetForm {
  name: string;
  asset_id: string;
  type: string;
  serial_number?: string;
  purchase_date?: string;
}

// ── Component Prop Types ───────────────────────────────
export type StatusVariant = "default" | "leave" | "task" | "asset" | "payroll";
export type StatColor = "primary" | "accent" | "warning" | "success" | "destructive" | "info";

export interface StatTrend {
  value: number;
  positive: boolean;
}

// ── Utility Types ──────────────────────────────────────
export type AppRole = UserRole;

export function isHROrAdmin(role?: UserRole): boolean {
  return role === "super_admin" || role === "hr";
}

export function canApproveLeave(role?: UserRole): boolean {
  return role === "hr" || role === "manager" || role === "super_admin" || role === "director";
}

export function getWorkflowStageLabel(stage?: string): string {
  if (!stage) return "Unknown";
  const labels: Record<string, string> = {
    pending: "Pending",
    pending_manager: "Awaiting Manager",
    pending_hr: "Awaiting HR",
    pending_director: "Awaiting Director",
    clarification_requested: "Clarification Needed",
    approved: "Approved",
    rejected: "Rejected",
  };
  return labels[stage] || stage;
}

export function getWorkflowStageColor(stage?: string): string {
  if (!stage) return "badge-info";
  const colors: Record<string, string> = {
    pending: "badge-warning",
    pending_manager: "badge-warning",
    pending_hr: "badge-info",
    pending_director: "badge-primary",
    clarification_requested: "badge-warning",
    approved: "badge-success",
    rejected: "badge-destructive",
  };
  return colors[stage] || "badge-info";
}
