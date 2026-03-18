import type { LeaveRequest } from "@/types";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import StatusBadge from "@/components/shared/StatusBadge";
import { ApprovalChain, AuditTimeline } from "./WorkflowComponents";
import { useLeaveApprovalAction } from "@/hooks/useSupabaseQuery";
import { useAuth } from "@/contexts/AuthContext";
import { canApproveLeave, getWorkflowStageLabel } from "@/types";
import { Check, X, MessageSquare } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

interface LeaveDetailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  leave: LeaveRequest | null;
}

export default function LeaveDetailDialog({ open, onOpenChange, leave }: LeaveDetailDialogProps) {
  const { user } = useAuth();
  const approvalAction = useLeaveApprovalAction();
  const [comment, setComment] = useState("");

  if (!leave) return null;

  const showActions = canApproveLeave(user?.role) && 
    (leave.status === "pending" || leave.status === "clarification_requested") &&
    leave.current_approver_role &&
    (user?.role === leave.current_approver_role || user?.role === "super_admin");

  const handleAction = async (action: "approve" | "reject" | "clarification") => {
    try {
      await approvalAction.mutateAsync({ id: leave.id, action, comment: comment || undefined });
      toast.success(`Leave request ${action === "approve" ? "approved" : action === "reject" ? "rejected" : "clarification requested"}`);
      setComment("");
      onOpenChange(false);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Action failed");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Leave Request Details</DialogTitle>
          <DialogDescription>
            {leave.employees?.name || "Employee"} · {leave.type === "wfh" ? "WFH" : leave.type}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Summary */}
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <span className="text-muted-foreground">From:</span>
              <p className="font-medium">{leave.start_date}</p>
            </div>
            <div>
              <span className="text-muted-foreground">To:</span>
              <p className="font-medium">{leave.end_date}</p>
            </div>
            <div>
              <span className="text-muted-foreground">Total Days:</span>
              <p className="font-medium">{leave.total_days || "—"}</p>
            </div>
            <div>
              <span className="text-muted-foreground">Status:</span>
              <div className="mt-0.5"><StatusBadge status={leave.workflow_stage || leave.status} variant="leave" /></div>
            </div>
          </div>

          {leave.reason && (
            <div className="text-sm">
              <span className="text-muted-foreground">Reason:</span>
              <p className="mt-1 bg-muted/50 rounded p-2">{leave.reason}</p>
            </div>
          )}

          {/* Workflow Stage */}
          <div className="rounded-lg border p-3 space-y-2">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Approval Chain</p>
            <ApprovalChain steps={leave.approval_steps || []} />
            <p className="text-xs text-muted-foreground">
              Current Stage: {getWorkflowStageLabel(leave.workflow_stage)}
            </p>
          </div>

          {/* Tabs for timeline */}
          <Tabs defaultValue="timeline">
            <TabsList className="w-full">
              <TabsTrigger value="timeline" className="flex-1">Activity Timeline</TabsTrigger>
            </TabsList>
            <TabsContent value="timeline" className="mt-3">
              <AuditTimeline entries={leave.audit_log || []} />
            </TabsContent>
          </Tabs>

          {/* Approval Actions */}
          {showActions && (
            <div className="border-t pt-4 space-y-3">
              <Textarea
                placeholder="Add a comment (optional)..."
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                className="min-h-[60px]"
              />
              <div className="flex gap-2">
                <Button
                  onClick={() => handleAction("approve")}
                  disabled={approvalAction.isPending}
                  className="flex-1 gap-1.5"
                  variant="default"
                >
                  <Check className="w-4 h-4" /> Approve
                </Button>
                <Button
                  onClick={() => handleAction("reject")}
                  disabled={approvalAction.isPending}
                  variant="destructive"
                  className="flex-1 gap-1.5"
                >
                  <X className="w-4 h-4" /> Reject
                </Button>
                <Button
                  onClick={() => handleAction("clarification")}
                  disabled={approvalAction.isPending}
                  variant="outline"
                  className="gap-1.5"
                >
                  <MessageSquare className="w-4 h-4" />
                </Button>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
