import type { ApprovalStep, AuditLogEntry } from "@/types";
import { Check, X, Clock, MessageSquare, ArrowRight, AlertCircle } from "lucide-react";

// ── Approval Chain Visualization ──────────────────────
interface ApprovalChainProps {
  steps: ApprovalStep[];
}

const stepIcons: Record<string, React.ReactNode> = {
  approved: <Check className="w-3.5 h-3.5" />,
  rejected: <X className="w-3.5 h-3.5" />,
  pending: <Clock className="w-3.5 h-3.5" />,
  waiting: <Clock className="w-3.5 h-3.5 opacity-40" />,
};

const stepColors: Record<string, string> = {
  approved: "bg-emerald-500 text-white",
  rejected: "bg-destructive text-destructive-foreground",
  pending: "bg-amber-500 text-white",
  waiting: "bg-muted text-muted-foreground",
};

const roleLabels: Record<string, string> = {
  manager: "Manager",
  hr: "HR",
  director: "Director",
  super_admin: "Admin",
};

export function ApprovalChain({ steps }: ApprovalChainProps) {
  if (!steps || steps.length === 0) return null;

  return (
    <div className="flex items-center gap-1 flex-wrap">
      {steps.map((step, i) => (
        <div key={step.id} className="flex items-center gap-1">
          <div className="flex items-center gap-1.5">
            <span className={`inline-flex items-center justify-center w-6 h-6 rounded-full ${stepColors[step.status]}`}>
              {stepIcons[step.status]}
            </span>
            <span className="text-xs font-medium">{roleLabels[step.approver_role] || step.approver_role}</span>
          </div>
          {i < steps.length - 1 && <ArrowRight className="w-3 h-3 text-muted-foreground mx-1" />}
        </div>
      ))}
    </div>
  );
}

// ── Audit Timeline ────────────────────────────────────
interface AuditTimelineProps {
  entries: AuditLogEntry[];
}

const actionIcons: Record<string, React.ReactNode> = {
  submitted: <Clock className="w-4 h-4 text-primary" />,
  approved_step: <Check className="w-4 h-4 text-emerald-500" />,
  approved: <Check className="w-4 h-4 text-emerald-500" />,
  rejected: <X className="w-4 h-4 text-destructive" />,
  clarification_requested: <MessageSquare className="w-4 h-4 text-amber-500" />,
  escalated: <AlertCircle className="w-4 h-4 text-amber-500" />,
};

const actionLabels: Record<string, string> = {
  submitted: "Request Submitted",
  approved_step: "Step Approved",
  approved: "Fully Approved",
  rejected: "Rejected",
  clarification_requested: "Clarification Requested",
  escalated: "Escalated",
};

export function AuditTimeline({ entries }: AuditTimelineProps) {
  if (!entries || entries.length === 0) {
    return <p className="text-sm text-muted-foreground">No activity yet.</p>;
  }

  return (
    <div className="space-y-3">
      {entries.map((entry) => (
        <div key={entry.id} className="flex gap-3">
          <div className="flex flex-col items-center">
            <div className="w-8 h-8 rounded-full border-2 border-border flex items-center justify-center bg-card">
              {actionIcons[entry.action] || <Clock className="w-4 h-4" />}
            </div>
            <div className="w-px flex-1 bg-border" />
          </div>
          <div className="pb-4 flex-1 min-w-0">
            <p className="text-sm font-medium">{actionLabels[entry.action] || entry.action}</p>
            <p className="text-xs text-muted-foreground">
              by {entry.actor_name || "System"} ({entry.actor_role || "system"})
              {" · "}
              {new Date(entry.created_at).toLocaleString()}
            </p>
            {entry.comment && (
              <p className="text-xs text-muted-foreground mt-1 bg-muted/50 rounded p-2">{entry.comment}</p>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
