import { useState } from "react";
import { useExpenses, useExpenseMutations, useExpenseSummary } from "@/hooks/useExpenses";
import { useAuth } from "@/contexts/AuthContext";
import { isHROrAdmin } from "@/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import DataTable, { type Column } from "@/components/shared/DataTable";
import StatCard from "@/components/shared/StatCard";
import { TableSkeleton } from "@/components/shared/skeletons";
import { Plus, Trash2, Check, X, DollarSign, Receipt, Clock, CheckCircle, Eye, Banknote } from "lucide-react";
import ExpenseClaimDialog from "./ExpenseClaimDialog";
import ExpenseDetailDialog from "./ExpenseDetailDialog";
import type { ExpenseClaim } from "@/services/expenseService";

const STATUS_COLORS: Record<string, string> = {
  submitted: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
  under_review: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300",
  approved: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
  reimbursed: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300",
  rejected: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
};

const TYPE_LABELS: Record<string, string> = {
  travel: "Travel",
  food: "Food",
  office_purchase: "Office Purchase",
  client_meeting: "Client Meeting",
  other: "Other",
};

export default function ExpensesTab() {
  const { user } = useAuth();
  const canManage = isHROrAdmin(user?.role);
  const isManagerOrAbove = user?.role === "manager" || user?.role === "director" || canManage;

  const [claimDialogOpen, setClaimDialogOpen] = useState(false);
  const [selectedExpenseId, setSelectedExpenseId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [page, setPage] = useState(1);

  const params: Record<string, string> = { page: String(page), page_size: "20" };
  if (statusFilter) params.status = statusFilter;
  if (typeFilter) params.expense_type = typeFilter;

  const { data, isLoading } = useExpenses(params);
  const { data: summary } = useExpenseSummary();
  const { deleteExpense, approveExpense, rejectExpense, reimburseExpense } = useExpenseMutations();

  const handleQuickApprove = (id: string) => {
    approveExpense.mutate({ id });
  };

  const handleQuickReject = (id: string) => {
    const reason = prompt("Reason for rejection:");
    if (reason) rejectExpense.mutate({ id, reason });
  };

  const columns: Column<ExpenseClaim>[] = [
    {
      key: "title",
      header: "Title",
      render: (row) => (
        <button onClick={() => setSelectedExpenseId(row.id)} className="font-medium text-primary hover:underline text-left">
          {row.title}
        </button>
      ),
    },
    ...(isManagerOrAbove ? [{
      key: "employee",
      header: "Employee",
      render: (row: ExpenseClaim) => row.employees?.name || "—",
    }] : []),
    {
      key: "type",
      header: "Type",
      render: (row) => (
        <Badge variant="outline">{TYPE_LABELS[row.expense_type] || row.expense_type}</Badge>
      ),
    },
    {
      key: "amount",
      header: "Amount",
      align: "right" as const,
      render: (row) => <span className="font-mono font-medium">${Number(row.amount).toLocaleString()}</span>,
    },
    {
      key: "date",
      header: "Date",
      render: (row) => new Date(row.expense_date).toLocaleDateString(),
    },
    {
      key: "receipts",
      header: "Receipts",
      render: (row) => {
        const count = (row as any).expense_receipts?.length || 0;
        return count > 0 ? (
          <Badge variant="secondary" className="gap-1"><Receipt className="w-3 h-3" />{count}</Badge>
        ) : <span className="text-muted-foreground text-xs">None</span>;
      },
    },
    {
      key: "status",
      header: "Status",
      render: (row) => (
        <Badge variant="secondary" className={STATUS_COLORS[row.status] || ""}>
          {row.status.replace("_", " ")}
        </Badge>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      render: (row) => (
        <div className="flex items-center gap-1">
          <Button size="sm" variant="ghost" onClick={() => setSelectedExpenseId(row.id)} title="View Details">
            <Eye className="w-3.5 h-3.5" />
          </Button>
          {isManagerOrAbove && (row.status === "submitted" || row.status === "under_review") && (
            <>
              <Button size="sm" variant="ghost" className="text-green-600" onClick={() => handleQuickApprove(row.id)} title="Approve" disabled={approveExpense.isPending}>
                <Check className="w-3.5 h-3.5" />
              </Button>
              <Button size="sm" variant="ghost" className="text-destructive" onClick={() => handleQuickReject(row.id)} title="Reject" disabled={rejectExpense.isPending}>
                <X className="w-3.5 h-3.5" />
              </Button>
            </>
          )}
          {canManage && row.status === "approved" && (
            <Button size="sm" variant="ghost" className="text-emerald-600" onClick={() => reimburseExpense.mutate(row.id)} title="Reimburse" disabled={reimburseExpense.isPending}>
              <Banknote className="w-3.5 h-3.5" />
            </Button>
          )}
          {row.status === "submitted" && !isManagerOrAbove && (
            <Button size="sm" variant="ghost" className="text-destructive" onClick={() => deleteExpense.mutate(row.id)} title="Delete">
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Claims" value={summary?.total_claims || 0} icon={Receipt} color="primary" delay={0} />
        <StatCard title="Total Amount" value={`$${(summary?.total_amount || 0).toLocaleString()}`} icon={DollarSign} color="info" delay={0.05} />
        <StatCard title="Pending" value={summary?.pending_count || 0} icon={Clock} color="warning" delay={0.1} />
        <StatCard title="Reimbursed" value={`$${(summary?.reimbursed_amount || 0).toLocaleString()}`} icon={CheckCircle} color="success" delay={0.15} />
      </div>

      {/* Filters and Actions */}
      <div className="flex flex-wrap items-center gap-3">
        <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v === "all" ? "" : v); setPage(1); }}>
          <SelectTrigger className="w-[160px]"><SelectValue placeholder="All Statuses" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="submitted">Submitted</SelectItem>
            <SelectItem value="under_review">Under Review</SelectItem>
            <SelectItem value="approved">Approved</SelectItem>
            <SelectItem value="reimbursed">Reimbursed</SelectItem>
            <SelectItem value="rejected">Rejected</SelectItem>
          </SelectContent>
        </Select>

        <Select value={typeFilter} onValueChange={(v) => { setTypeFilter(v === "all" ? "" : v); setPage(1); }}>
          <SelectTrigger className="w-[160px]"><SelectValue placeholder="All Types" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            <SelectItem value="travel">Travel</SelectItem>
            <SelectItem value="food">Food</SelectItem>
            <SelectItem value="office_purchase">Office Purchase</SelectItem>
            <SelectItem value="client_meeting">Client Meeting</SelectItem>
            <SelectItem value="other">Other</SelectItem>
          </SelectContent>
        </Select>

        <div className="ml-auto">
          <Button onClick={() => setClaimDialogOpen(true)} className="gap-2">
            <Plus className="w-4 h-4" /> Submit Expense
          </Button>
        </div>
      </div>

      {/* Table */}
      {isLoading ? <TableSkeleton /> : (
        <DataTable
          columns={columns}
          data={data?.data || []}
          keyExtractor={(r) => r.id}
          emptyMessage="No expense claims found"
          pagination={{ page, pageSize: 20, total: data?.total || 0, onPageChange: setPage }}
        />
      )}

      {/* Dialogs */}
      <ExpenseClaimDialog open={claimDialogOpen} onClose={() => setClaimDialogOpen(false)} />
      <ExpenseDetailDialog expenseId={selectedExpenseId} onClose={() => setSelectedExpenseId(null)} />
    </div>
  );
}
