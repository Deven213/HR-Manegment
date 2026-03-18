import { useMemo, useState, useRef } from "react";
import PageHeader from "@/components/shared/PageHeader";
import StatusBadge from "@/components/shared/StatusBadge";
import StatCard from "@/components/shared/StatCard";
import { PayrollPageSkeleton } from "@/components/shared/skeletons";
import DataTable, { type Column } from "@/components/shared/DataTable";
import { ErrorBoundary } from "@/components/shared/ErrorBoundary";
import { usePaginatedPayrollRecords, useRunPayroll, useMarkPayrollPaid, useBulkPayAll } from "@/hooks/useSupabaseQuery";
import { usePayNow, useBulkTransfer } from "@/hooks/usePayrollExtended";
import { useAuth } from "@/contexts/AuthContext";
import { DollarSign, TrendingUp, Users, FileText, Play, CheckCircle, Download, Edit, Banknote, Settings2, Building2, Send, ScrollText, BarChart3, ArrowUpDown, ShieldCheck, Receipt } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { toast } from "sonner";
import type { PayrollRecord } from "@/types";
import { isHROrAdmin } from "@/types";
import EditPayslipDialog from "@/components/payroll/EditPayslipDialog";
import SalaryStructureDialog from "@/components/payroll/SalaryStructureDialog";
import BankDetailsDialog from "@/components/payroll/BankDetailsDialog";
import OTPVerificationDialog from "@/components/payroll/OTPVerificationDialog";
import TransactionTracker from "@/components/payroll/TransactionTracker";
import PayrollAuditLogs from "@/components/payroll/PayrollAuditLogs";
import PayrollDashboardSummary from "@/components/payroll/PayrollDashboardSummary";
import PayrollReports from "@/components/payroll/PayrollReports";
import ExpensesTab from "@/components/expenses/ExpensesTab";
import ExpenseReports from "@/components/expenses/ExpenseReports";

export default function PayrollPage() {
  const { user } = useAuth();
  const runPayroll = useRunPayroll();
  const markPaid = useMarkPayrollPaid();
  const bulkPay = useBulkPayAll();
  const payNow = usePayNow();
  const bulkTransfer = useBulkTransfer();

  const [runDialogOpen, setRunDialogOpen] = useState(false);
  const [payslipRecord, setPayslipRecord] = useState<PayrollRecord | null>(null);
  const [editRecord, setEditRecord] = useState<PayrollRecord | null>(null);
  const [salaryDialogOpen, setSalaryDialogOpen] = useState(false);
  const [bankDialogOpen, setBankDialogOpen] = useState(false);
  const [otpDialogOpen, setOtpDialogOpen] = useState(false);
  const [otpPurpose, setOtpPurpose] = useState("payment");
  const [pendingPayRecordId, setPendingPayRecordId] = useState<string | null>(null);
  const [otpVerified, setOtpVerified] = useState(false);
  const [page, setPage] = useState(1);
  const pageSize = 20;
  const [month, setMonth] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  });
  const payslipRef = useRef<HTMLDivElement>(null);

  const { data: result, isLoading } = usePaginatedPayrollRecords({ page, pageSize });
  const payrollRecords = result?.data || [];
  const total = result?.total || 0;

  const totalPayroll = useMemo(() =>
    payrollRecords.reduce((a, p) => a + Number(p.net_salary), 0),
    [payrollRecords]
  );
  const paidCount = useMemo(() =>
    payrollRecords.filter(p => p.status === "paid").length,
    [payrollRecords]
  );
  const pendingCount = payrollRecords.length - paidCount;

  const handleRunPayroll = async () => {
    try {
      const result = await runPayroll.mutateAsync(month);
      toast.success(result.message);
      setRunDialogOpen(false);
    } catch (e: any) {
      const msg = e.message || "Payroll run failed";
      if (msg.toLowerCase().includes("already run")) {
        toast.warning(`Payroll for ${month} has already been processed. Please select a different month.`);
      } else {
        toast.error(msg);
      }
    }
  };

  const handleMarkPaid = async (id: string) => {
    try {
      await markPaid.mutateAsync(id);
      toast.success("Marked as paid");
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const handleBulkPay = async () => {
    if (pendingCount === 0) {
      toast.info("No pending records to pay");
      return;
    }
    try {
      const result = await bulkPay.mutateAsync(undefined);
      toast.success(result.message);
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  // PayNow flow: requires OTP first
  const handlePayNowClick = (recordId: string) => {
    setPendingPayRecordId(recordId);
    setOtpPurpose("payment");
    setOtpVerified(false);
    setOtpDialogOpen(true);
  };

  const handleBulkTransferClick = () => {
    setOtpPurpose("bulk_transfer");
    setOtpVerified(false);
    setOtpDialogOpen(true);
  };

  const handleOTPVerified = async () => {
    setOtpVerified(true);
    setOtpDialogOpen(false);

    if (otpPurpose === "payment" && pendingPayRecordId) {
      try {
        const result = await payNow.mutateAsync({ payroll_record_id: pendingPayRecordId, otp_verified: true });
        if (result.success) {
          toast.success(`Payment successful! Ref: ${result.transaction_ref}`);
        } else {
          toast.error(result.message);
        }
      } catch (e: any) {
        toast.error(e.message);
      }
      setPendingPayRecordId(null);
    } else if (otpPurpose === "bulk_transfer") {
      try {
        const result = await bulkTransfer.mutateAsync({ otp_verified: true });
        toast.success(result.message);
      } catch (e: any) {
        toast.error(e.message);
      }
    }
  };

  const handleDownloadPayslip = () => {
    if (!payslipRecord) return;
    const pr = payslipRecord;
    const content = `
====================================
           PAYSLIP
====================================
Employee:        ${pr.employees?.name || "—"}
Month:           ${pr.month}
Payment Date:    ${pr.payment_date || "Pending"}
------------------------------------
Basic Salary:    $${Number(pr.basic_salary).toLocaleString()}
Allowances:      $${Number(pr.allowances).toLocaleString()}
Bonus:           $${Number(pr.bonus).toLocaleString()}
------------------------------------
Leave Deductions: -$${Number(pr.leave_deductions || 0).toLocaleString()}
Other Deductions: -$${(Number(pr.deductions) - Number(pr.leave_deductions || 0)).toLocaleString()}
Total Deductions: -$${Number(pr.deductions).toLocaleString()}
------------------------------------
NET SALARY:      $${Number(pr.net_salary).toLocaleString()}
====================================
Status:          ${pr.status.toUpperCase()}
    `.trim();

    const blob = new Blob([content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `payslip-${pr.employees?.name?.replace(/\s+/g, "-") || "employee"}-${pr.month}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const canManage = isHROrAdmin(user?.role);

  const columns: Column<PayrollRecord>[] = useMemo(() => [
    { key: "employee", header: "Employee", render: (pr) => <span className="font-medium">{pr.employees?.name || "—"}</span> },
    { key: "month", header: "Month", render: (pr) => <>{pr.month}</> },
    { key: "basic", header: "Basic", align: "right" as const, render: (pr) => <span className="font-mono">${Number(pr.basic_salary).toLocaleString()}</span> },
    { key: "allowances", header: "Allowances", align: "right" as const, render: (pr) => <span className="font-mono text-success">${Number(pr.allowances).toLocaleString()}</span> },
    { key: "bonus", header: "Bonus", align: "right" as const, render: (pr) => {
      const val = Number(pr.bonus);
      return val > 0 ? <span className="font-mono text-accent">${val.toLocaleString()}</span> : <span className="font-mono text-muted-foreground">$0</span>;
    }},
    { key: "deductions", header: "Deductions", align: "right" as const, render: (pr) => <span className="font-mono text-destructive">-${Number(pr.deductions).toLocaleString()}</span> },
    { key: "net", header: "Net Salary", align: "right" as const, render: (pr) => <span className="font-mono font-semibold">${Number(pr.net_salary).toLocaleString()}</span> },
    { key: "status", header: "Status", render: (pr) => <StatusBadge status={pr.status} variant="payroll" /> },
    { key: "actions", header: "Actions", render: (pr) => (
      <div className="flex items-center gap-1">
        <Button variant="ghost" size="sm" onClick={() => setPayslipRecord(pr)} title="View Payslip">
          <FileText className="w-4 h-4" />
        </Button>
        {canManage && pr.status === "pending" && (
          <>
            <Button variant="ghost" size="sm" onClick={() => setEditRecord(pr)} title="Edit Payslip">
              <Edit className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="sm" onClick={() => handleMarkPaid(pr.id)} title="Mark as Paid" disabled={markPaid.isPending}>
              <CheckCircle className="w-4 h-4 text-success" />
            </Button>
            <Button variant="ghost" size="sm" onClick={() => handlePayNowClick(pr.id)} title="Pay Now (Bank Transfer)" disabled={payNow.isPending}>
              <Send className="w-4 h-4 text-primary" />
            </Button>
          </>
        )}
      </div>
    )},
  ], [canManage, markPaid.isPending, payNow.isPending]);

  if (isLoading && !result) return <PayrollPageSkeleton />;

  return (
    <ErrorBoundary>
      <PageHeader
        title="Payroll"
        subtitle="Manage employee compensation, transfers, and payment processing"
        action={canManage ? { label: "Run Payroll", icon: Play, onClick: () => setRunDialogOpen(true) } : undefined}
      />

      <Tabs defaultValue="records" className="space-y-6">
        <TabsList className="grid w-full grid-cols-2 lg:grid-cols-7">
          <TabsTrigger value="records" className="gap-2">
            <DollarSign className="w-4 h-4" />
            Records
          </TabsTrigger>
          <TabsTrigger value="expenses" className="gap-2">
            <Receipt className="w-4 h-4" />
            Expenses
          </TabsTrigger>
          {canManage && (
            <>
              <TabsTrigger value="transactions" className="gap-2">
                <ArrowUpDown className="w-4 h-4" />
                Transactions
              </TabsTrigger>
              <TabsTrigger value="expense-reports" className="gap-2">
                <Receipt className="w-4 h-4" />
                Expense Reports
              </TabsTrigger>
              <TabsTrigger value="reports" className="gap-2">
                <BarChart3 className="w-4 h-4" />
                Reports
              </TabsTrigger>
              <TabsTrigger value="audit" className="gap-2">
                <ScrollText className="w-4 h-4" />
                Audit Logs
              </TabsTrigger>
              <TabsTrigger value="dashboard" className="gap-2">
                <TrendingUp className="w-4 h-4" />
                Dashboard
              </TabsTrigger>
            </>
          )}
        </TabsList>

        {/* Records Tab */}
        <TabsContent value="records" className="space-y-6">
          {/* Admin Actions Bar */}
          {canManage && (
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" className="gap-2" onClick={() => setSalaryDialogOpen(true)}>
                <Settings2 className="w-4 h-4" />
                Salary Structure
              </Button>
              <Button variant="outline" className="gap-2" onClick={() => setBankDialogOpen(true)}>
                <Building2 className="w-4 h-4" />
                Bank Details
              </Button>
              <Button variant="outline" className="gap-2" onClick={handleBulkPay} disabled={bulkPay.isPending || pendingCount === 0}>
                <Banknote className="w-4 h-4" />
                {bulkPay.isPending ? "Processing..." : `Pay All (${pendingCount})`}
              </Button>
              <Button className="gap-2" onClick={handleBulkTransferClick} disabled={bulkTransfer.isPending || pendingCount === 0}>
                <Send className="w-4 h-4" />
                {bulkTransfer.isPending ? "Transferring..." : `Bulk Transfer (${pendingCount})`}
              </Button>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard title="Total Payroll (page)" value={`$${totalPayroll.toLocaleString()}`} icon={DollarSign} color="success" delay={0} />
            <StatCard title="Employees Paid" value={paidCount} subtitle={`of ${payrollRecords.length} on page`} icon={Users} color="primary" delay={0.05} />
            <StatCard title="Pending" value={pendingCount} icon={TrendingUp} color="warning" delay={0.1} />
            <StatCard title="Total Records" value={total.toLocaleString()} icon={FileText} color="info" delay={0.15} />
          </div>

          <DataTable
            columns={columns}
            data={payrollRecords}
            keyExtractor={(pr) => pr.id}
            emptyMessage="No payroll records. Run payroll to generate records."
            pagination={{ page, pageSize, total, onPageChange: setPage }}
          />
        </TabsContent>

        {/* Expenses Tab */}
        <TabsContent value="expenses">
          <ExpensesTab />
        </TabsContent>

        {/* Transactions Tab */}
        {canManage && (
          <TabsContent value="transactions">
            <TransactionTracker />
          </TabsContent>
        )}

        {/* Expense Reports Tab */}
        {canManage && (
          <TabsContent value="expense-reports">
            <ExpenseReports />
          </TabsContent>
        )}

        {/* Reports Tab */}
        {canManage && (
          <TabsContent value="reports">
            <PayrollReports />
          </TabsContent>
        )}

        {/* Audit Logs Tab */}
        {canManage && (
          <TabsContent value="audit">
            <PayrollAuditLogs />
          </TabsContent>
        )}

        {/* Dashboard Tab */}
        {canManage && (
          <TabsContent value="dashboard">
            <PayrollDashboardSummary />
          </TabsContent>
        )}
      </Tabs>

      {/* Run Payroll Dialog */}
      <Dialog open={runDialogOpen} onOpenChange={setRunDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Run Payroll</DialogTitle>
            <DialogDescription>
              Calculate salaries for all active employees. Leave deductions will be applied automatically for excess leaves.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="month">Payroll Month</Label>
              <Input id="month" type="month" value={month} onChange={(e) => setMonth(e.target.value)} />
            </div>
            <div className="text-sm text-muted-foreground space-y-1">
              <p>• Base salary from employee records</p>
              <p>• Custom allowance % per employee</p>
              <p>• Leave deductions for days exceeding allowed limit</p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRunDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleRunPayroll} disabled={runPayroll.isPending} className="gap-2">
              <Play className="w-4 h-4" />
              {runPayroll.isPending ? "Processing..." : "Run Payroll"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Payslip View Dialog */}
      <Dialog open={!!payslipRecord} onOpenChange={(open) => !open && setPayslipRecord(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Payslip</DialogTitle>
            <DialogDescription>
              {payslipRecord?.employees?.name} — {payslipRecord?.month}
            </DialogDescription>
          </DialogHeader>
          {payslipRecord && (
            <div ref={payslipRef} className="space-y-4 py-4">
              <div className="border rounded-lg p-4 space-y-3 bg-muted/30">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Employee</span>
                  <span className="font-medium">{payslipRecord.employees?.name || "—"}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Month</span>
                  <span className="font-medium">{payslipRecord.month}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Payment Date</span>
                  <span className="font-medium">{payslipRecord.payment_date || "Pending"}</span>
                </div>
                <hr className="border-border" />
                <div className="flex justify-between text-sm">
                  <span>Basic Salary</span>
                  <span className="font-mono">${Number(payslipRecord.basic_salary).toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>Allowances</span>
                  <span className="font-mono text-success">+${Number(payslipRecord.allowances).toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>Bonus</span>
                  <span className="font-mono text-accent">+${Number(payslipRecord.bonus).toLocaleString()}</span>
                </div>
                <hr className="border-border" />
                <div className="flex justify-between text-sm">
                  <span>Leave Deductions</span>
                  <span className="font-mono text-warning">-${Number(payslipRecord.leave_deductions || 0).toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>Total Deductions</span>
                  <span className="font-mono text-destructive">-${Number(payslipRecord.deductions).toLocaleString()}</span>
                </div>
                <hr className="border-border" />
                <div className="flex justify-between text-sm font-semibold text-lg">
                  <span>Net Salary</span>
                  <span className="font-mono">${Number(payslipRecord.net_salary).toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>Status</span>
                  <StatusBadge status={payslipRecord.status} variant="payroll" />
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setPayslipRecord(null)}>Close</Button>
            <Button onClick={handleDownloadPayslip} className="gap-2">
              <Download className="w-4 h-4" />
              Download Payslip
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Payslip Dialog */}
      <EditPayslipDialog record={editRecord} onClose={() => setEditRecord(null)} />

      {/* Salary Structure Dialog */}
      <SalaryStructureDialog open={salaryDialogOpen} onClose={() => setSalaryDialogOpen(false)} />

      {/* Bank Details Dialog */}
      <BankDetailsDialog open={bankDialogOpen} onClose={() => setBankDialogOpen(false)} />

      {/* OTP Verification Dialog */}
      <OTPVerificationDialog
        open={otpDialogOpen}
        purpose={otpPurpose}
        onVerified={handleOTPVerified}
        onClose={() => {
          setOtpDialogOpen(false);
          setPendingPayRecordId(null);
        }}
      />
    </ErrorBoundary>
  );
}
