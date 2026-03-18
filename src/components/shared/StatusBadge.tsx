import type { StatusVariant } from "@/types";

interface StatusBadgeProps {
  status: string;
  variant?: StatusVariant;
}

const variantMap: Record<string, Record<string, string>> = {
  default: {
    active: "badge-success",
    inactive: "badge-destructive",
    pending: "badge-warning",
    approved: "badge-success",
    rejected: "badge-destructive",
    present: "badge-success",
    leave_deducted: "badge-destructive",
  },
  leave: {
    pending: "badge-warning",
    approved: "badge-success",
    rejected: "badge-destructive",
    clarification_requested: "badge-info",
    pending_manager: "badge-warning",
    pending_hr: "badge-info",
    pending_director: "badge-primary",
  },
  task: {
    todo: "badge-info",
    in_progress: "badge-warning",
    review: "badge-primary",
    done: "badge-success",
  },
  asset: {
    assigned: "badge-success",
    available: "badge-info",
    maintenance: "badge-warning",
    retired: "badge-destructive",
  },
  payroll: {
    paid: "badge-success",
    pending: "badge-warning",
  },
};

const labelMap: Record<string, string> = {
  todo: "To Do",
  in_progress: "In Progress",
  review: "Review",
  done: "Done",
  wfh: "Work From Home",
  active: "Active",
  inactive: "Inactive",
  pending: "Pending",
  approved: "Approved",
  rejected: "Rejected",
  assigned: "Assigned",
  available: "Available",
  maintenance: "Maintenance",
  retired: "Retired",
  paid: "Paid",
  completed: "Completed",
  on_hold: "On Hold",
  cancelled: "Cancelled",
  present: "Present",
  leave_deducted: "Leave Deducted",
  clarification_requested: "Clarification Needed",
  pending_manager: "Awaiting Manager",
  pending_hr: "Awaiting HR",
  pending_director: "Awaiting Director",
};

export default function StatusBadge({ status, variant = "default" }: StatusBadgeProps) {
  const map = variantMap[variant] || variantMap.default;
  const className = map[status] || "badge-info";
  return <span className={className}>{labelMap[status] || status}</span>;
}
