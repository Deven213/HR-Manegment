import { useState, useMemo, useCallback } from "react";
import PageHeader from "@/components/shared/PageHeader";
import StatusBadge from "@/components/shared/StatusBadge";
import { LeavePageSkeleton } from "@/components/shared/skeletons";
import { ErrorBoundary } from "@/components/shared/ErrorBoundary";
import { useAuth } from "@/contexts/AuthContext";
import { usePaginatedLeaveRequests, useLeaveApprovalAction, useCurrentEmployee } from "@/hooks/useSupabaseQuery";
import { canApproveLeave } from "@/types";
import type { LeaveRequest } from "@/types";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, Check, X, MessageSquare, Eye, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, CalendarDays } from "lucide-react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import EmptyState from "@/components/shared/EmptyState";
import StatCard from "@/components/shared/StatCard";
import { ApprovalChain } from "@/components/leave/WorkflowComponents";
import ApplyLeaveDialog from "@/components/leave/ApplyLeaveDialog";
import LeaveDetailDialog from "@/components/leave/LeaveDetailDialog";

// ── Leave Table ────────────────────────────────────────
interface LeaveTableProps {
  data: LeaveRequest[];
  showActions: boolean;
  userRole?: string;
  onApprove: (id: string) => void;
  onReject: (id: string) => void;
  onClarification: (id: string) => void;
  onViewDetail: (leave: LeaveRequest) => void;
  pagination?: { page: number; pageSize: number; total: number; onPageChange: (p: number) => void };
}

function LeaveTable({ data, showActions, userRole, onApprove, onReject, onClarification, onViewDetail, pagination }: LeaveTableProps) {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="table-container">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-muted/50">
              <th className="text-left py-3 px-4 font-medium text-muted-foreground">Employee</th>
              <th className="text-left py-3 px-4 font-medium text-muted-foreground">Type</th>
              <th className="text-left py-3 px-4 font-medium text-muted-foreground">Dates</th>
              <th className="text-left py-3 px-4 font-medium text-muted-foreground">Days</th>
              <th className="text-left py-3 px-4 font-medium text-muted-foreground">Approval Chain</th>
              <th className="text-left py-3 px-4 font-medium text-muted-foreground">Status</th>
              <th className="text-left py-3 px-4 font-medium text-muted-foreground">Actions</th>
            </tr>
          </thead>
          <tbody>
            {data.map((lr) => {
              const canAct = showActions &&
                (lr.status === "pending" || lr.status === "clarification_requested") &&
                (userRole === lr.current_approver_role || userRole === "super_admin");

              return (
                <tr key={lr.id} className="border-b last:border-0 hover:bg-muted/30">
                  <td className="py-3 px-4 font-medium">{lr.employees?.name || "—"}</td>
                  <td className="py-3 px-4 capitalize">{lr.type === "wfh" ? "WFH" : lr.type}</td>
                  <td className="py-3 px-4 text-muted-foreground">
                    {lr.start_date} – {lr.end_date}
                  </td>
                  <td className="py-3 px-4">{lr.total_days || "—"}</td>
                  <td className="py-3 px-4">
                    <ApprovalChain steps={lr.approval_steps || []} />
                  </td>
                  <td className="py-3 px-4">
                    <StatusBadge status={lr.workflow_stage || lr.status} variant="leave" />
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex gap-1">
                      <Button size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={() => onViewDetail(lr)} title="View details">
                        <Eye className="w-4 h-4" />
                      </Button>
                      {canAct && (
                        <>
                          <Button size="sm" variant="ghost" className="text-emerald-600 hover:text-emerald-700 h-7 w-7 p-0" onClick={() => onApprove(lr.id)} title="Approve">
                             <Check className="w-4 h-4" />
                           </Button>
                           <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive h-7 w-7 p-0" onClick={() => onReject(lr.id)} title="Reject">
                             <X className="w-4 h-4" />
                           </Button>
                           <Button size="sm" variant="ghost" className="text-amber-600 hover:text-amber-700 h-7 w-7 p-0" onClick={() => onClarification(lr.id)} title="Request clarification">
                             <MessageSquare className="w-4 h-4" />
                           </Button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
            {data.length === 0 && (
              <EmptyState asTableRow colSpan={7} title="No leave requests" />
            )}
          </tbody>
        </table>
      </div>
      {pagination && pagination.total > 0 && (
        <div className="flex items-center justify-between px-4 py-3 border-t">
          <p className="text-sm text-muted-foreground">
            {((pagination.page - 1) * pagination.pageSize) + 1}–{Math.min(pagination.page * pagination.pageSize, pagination.total)} of {pagination.total.toLocaleString()}
          </p>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="sm" className="h-8 w-8 p-0" disabled={pagination.page <= 1} onClick={() => pagination.onPageChange(1)}>
              <ChevronsLeft className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="sm" className="h-8 w-8 p-0" disabled={pagination.page <= 1} onClick={() => pagination.onPageChange(pagination.page - 1)}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="text-sm px-2 font-medium">{pagination.page} / {Math.max(1, Math.ceil(pagination.total / pagination.pageSize))}</span>
            <Button variant="ghost" size="sm" className="h-8 w-8 p-0" disabled={pagination.page >= Math.ceil(pagination.total / pagination.pageSize)} onClick={() => pagination.onPageChange(pagination.page + 1)}>
              <ChevronRight className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="sm" className="h-8 w-8 p-0" disabled={pagination.page >= Math.ceil(pagination.total / pagination.pageSize)} onClick={() => pagination.onPageChange(Math.ceil(pagination.total / pagination.pageSize))}>
              <ChevronsRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </motion.div>
  );
}

// ── Main Page ──────────────────────────────────────────
const TABS = ["all", "pending", "approved", "rejected", "clarification_requested"] as const;

export default function LeavePage() {
  const { user } = useAuth();
  const { data: currentEmployee } = useCurrentEmployee();
  const approvalAction = useLeaveApprovalAction();
  const [showApply, setShowApply] = useState(false);
  const [detailLeave, setDetailLeave] = useState<LeaveRequest | null>(null);
  const [activeTab, setActiveTab] = useState<string>("all");
  const [page, setPage] = useState(1);
  const pageSize = 20;

  const showActions = canApproveLeave(user?.role);

  const filters: Record<string, string> = {};
  if (activeTab !== "all") {
    filters.filter_status = activeTab;
  }

  const { data: result, isLoading } = usePaginatedLeaveRequests({ page, pageSize, filters });
  const leaveRequests = result?.data || [];
  const total = result?.total || 0;
  const leaveBalance = currentEmployee?.leave_balance ?? 0;

  const handleAction = useCallback(async (id: string, action: "approve" | "reject" | "clarification") => {
    try {
      await approvalAction.mutateAsync({ id, action });
      toast.success(`Leave ${action === "approve" ? "approved" : action === "reject" ? "rejected" : "clarification requested"}`);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed");
    }
  }, [approvalAction]);

  const handleTabChange = useCallback((tab: string) => {
    setActiveTab(tab);
    setPage(1);
  }, []);

  if (isLoading && !result) return <LeavePageSkeleton />;

  return (
    <ErrorBoundary>
      <PageHeader
        title="Leave Management"
        subtitle="Manage leave requests with automated approval workflows"
        action={currentEmployee ? { label: "Apply for Leave", icon: Plus, onClick: () => setShowApply(true) } : undefined}
      />

      {/* Leave Balance Card */}
      {currentEmployee && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <StatCard title="Leave Balance" value={`${leaveBalance} days`} icon={CalendarDays} color="primary" />
          <StatCard title="Approved Leaves" value={leaveRequests.filter(l => l.status === "approved").length} icon={Check} color="success" />
          <StatCard title="Pending Requests" value={leaveRequests.filter(l => l.status === "pending").length} icon={Eye} color="warning" />
        </div>
      )}

      <Tabs value={activeTab} onValueChange={handleTabChange}>
        <TabsList className="mb-6">
          {TABS.map(tab => (
            <TabsTrigger key={tab} value={tab} className="capitalize">
              {tab === "all" ? "All" : tab === "clarification_requested" ? "Clarification" : tab}
            </TabsTrigger>
          ))}
        </TabsList>

        {TABS.map(tab => (
          <TabsContent key={tab} value={tab}>
            <LeaveTable
              data={leaveRequests}
              showActions={showActions}
              userRole={user?.role}
              onApprove={(id) => handleAction(id, "approve")}
              onReject={(id) => handleAction(id, "reject")}
              onClarification={(id) => handleAction(id, "clarification")}
              onViewDetail={setDetailLeave}
              pagination={{ page, pageSize, total, onPageChange: setPage }}
            />
          </TabsContent>
        ))}
      </Tabs>

      <ApplyLeaveDialog
        open={showApply}
        onOpenChange={setShowApply}
        employeeId={currentEmployee?.id || null}
        leaveBalance={leaveBalance}
      />

      <LeaveDetailDialog
        open={!!detailLeave}
        onOpenChange={(open) => { if (!open) setDetailLeave(null); }}
        leave={detailLeave}
      />
    </ErrorBoundary>
  );
}
