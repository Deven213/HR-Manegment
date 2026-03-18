import { useState, useMemo, useCallback } from "react";
import { useAuth } from "@/contexts/AuthContext";
import {
  useCurrentEmployee,
  usePaginatedLeaveRequests,
  usePaginatedPayrollRecords,
  usePaginatedAssets,
  usePaginatedDocuments,
  useLeaveApprovalAction,
} from "@/hooks/useSupabaseQuery";
import { employeeService } from "@/services/employeeService";
import { ErrorBoundary } from "@/components/shared/ErrorBoundary";
import PageHeader from "@/components/shared/PageHeader";
import StatCard from "@/components/shared/StatCard";
import StatusBadge from "@/components/shared/StatusBadge";
import EmptyState from "@/components/shared/EmptyState";
import DataTable, { type Column } from "@/components/shared/DataTable";
import ApplyLeaveDialog from "@/components/leave/ApplyLeaveDialog";
import { ApprovalChain } from "@/components/leave/WorkflowComponents";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import {
  User, CalendarDays, DollarSign, Package, FileText,
  Plus, Edit, Save, X, Download, Eye,
} from "lucide-react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import type { LeaveRequest, PayrollRecord, Asset, Document } from "@/types";

// ── Profile Section ────────────────────────────────────
function ProfileSection({ employee, onSave }: { employee: any; onSave: (data: any) => Promise<void> }) {
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: employee?.name || "",
    phone: employee?.phone || "",
    address: employee?.address || "",
    date_of_birth: employee?.date_of_birth || "",
  });

  const handleEdit = () => {
    setForm({
      name: employee?.name || "",
      phone: employee?.phone || "",
      address: employee?.address || "",
      date_of_birth: employee?.date_of_birth || "",
    });
    setEditing(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSave(form);
      setEditing(false);
      toast.success("Profile updated");
    } catch (e: any) {
      toast.error(e.message || "Update failed");
    } finally {
      setSaving(false);
    }
  };

  if (!employee) return null;

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-lg">Personal Information</CardTitle>
          {!editing ? (
            <Button variant="outline" size="sm" onClick={handleEdit} className="gap-2">
              <Edit className="w-4 h-4" /> Edit
            </Button>
          ) : (
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => setEditing(false)} className="gap-1">
                <X className="w-4 h-4" /> Cancel
              </Button>
              <Button size="sm" onClick={handleSave} disabled={saving} className="gap-1">
                <Save className="w-4 h-4" /> {saving ? "Saving..." : "Save"}
              </Button>
            </div>
          )}
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-1">
              <Label className="text-muted-foreground text-xs">Full Name</Label>
              {editing ? (
                <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              ) : (
                <p className="font-medium">{employee.name}</p>
              )}
            </div>
            <div className="space-y-1">
              <Label className="text-muted-foreground text-xs">Email</Label>
              <p className="font-medium text-muted-foreground">{employee.email}</p>
            </div>
            <div className="space-y-1">
              <Label className="text-muted-foreground text-xs">Phone</Label>
              {editing ? (
                <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="Phone number" />
              ) : (
                <p className="font-medium">{employee.phone || "—"}</p>
              )}
            </div>
            <div className="space-y-1">
              <Label className="text-muted-foreground text-xs">Date of Birth</Label>
              {editing ? (
                <Input type="date" value={form.date_of_birth} onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })} />
              ) : (
                <p className="font-medium">{employee.date_of_birth || "—"}</p>
              )}
            </div>
            <div className="space-y-1 md:col-span-2">
              <Label className="text-muted-foreground text-xs">Address</Label>
              {editing ? (
                <Textarea value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="Address" rows={2} />
              ) : (
                <p className="font-medium">{employee.address || "—"}</p>
              )}
            </div>
            <div className="space-y-1">
              <Label className="text-muted-foreground text-xs">Employee ID</Label>
              <p className="font-medium text-muted-foreground">{employee.employee_id}</p>
            </div>
            <div className="space-y-1">
              <Label className="text-muted-foreground text-xs">Department</Label>
              <p className="font-medium text-muted-foreground">{employee.departments?.name || "—"}</p>
            </div>
            <div className="space-y-1">
              <Label className="text-muted-foreground text-xs">Role</Label>
              <p className="font-medium text-muted-foreground">{employee.role}</p>
            </div>
            <div className="space-y-1">
              <Label className="text-muted-foreground text-xs">Joining Date</Label>
              <p className="font-medium text-muted-foreground">{employee.joining_date}</p>
            </div>
            <div className="space-y-1">
              <Label className="text-muted-foreground text-xs">Employment Type</Label>
              <p className="font-medium text-muted-foreground">{employee.employment_type}</p>
            </div>
            <div className="space-y-1">
              <Label className="text-muted-foreground text-xs">Leave Allowance</Label>
              <p className="font-medium text-muted-foreground">{employee.allowed_leaves_per_month} days/month</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

// ── Main Portal Page ───────────────────────────────────
export default function MyPortalPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const { data: currentEmployee, isLoading: empLoading } = useCurrentEmployee();
  const [showApply, setShowApply] = useState(false);
  const [payslipRecord, setPayslipRecord] = useState<PayrollRecord | null>(null);
  const [leavePage, setLeavePage] = useState(1);
  const [payrollPage, setPayrollPage] = useState(1);
  const [assetPage, setAssetPage] = useState(1);
  const [docPage, setDocPage] = useState(1);
  const pageSize = 10;

  // Fetch data filtered to current employee via backend
  const { data: leaveResult } = usePaginatedLeaveRequests({ page: leavePage, pageSize });
  const { data: payrollResult } = usePaginatedPayrollRecords({ page: payrollPage, pageSize });
  const { data: assetResult } = usePaginatedAssets({ page: assetPage, pageSize });
  const { data: docResult } = usePaginatedDocuments({ page: docPage, pageSize });

  const leaveData = leaveResult?.data || [];
  const payrollData = payrollResult?.data || [];
  const assetData = assetResult?.data || [];
  const docData = docResult?.data || [];

  const handleProfileSave = useCallback(async (data: any) => {
    if (!currentEmployee) throw new Error("No employee record linked");
    await employeeService.update(currentEmployee.id, data);
    qc.invalidateQueries({ queryKey: ["current_employee"] });
  }, [currentEmployee, qc]);

  const handleDownloadPayslip = (pr: PayrollRecord) => {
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
    a.download = `payslip-${pr.month}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Columns
  const leaveColumns: Column<LeaveRequest>[] = useMemo(() => [
    { key: "type", header: "Type", render: (lr) => <span className="capitalize">{lr.type === "wfh" ? "WFH" : lr.type}</span> },
    { key: "dates", header: "Dates", render: (lr) => <span className="text-muted-foreground">{lr.start_date} – {lr.end_date}</span> },
    { key: "days", header: "Days", render: (lr) => <>{lr.total_days || "—"}</> },
    { key: "chain", header: "Approval Chain", render: (lr) => <ApprovalChain steps={lr.approval_steps || []} /> },
    { key: "status", header: "Status", render: (lr) => <StatusBadge status={lr.workflow_stage || lr.status} variant="leave" /> },
  ], []);

  const payrollColumns: Column<PayrollRecord>[] = useMemo(() => [
    { key: "month", header: "Month", render: (pr) => <span className="font-medium">{pr.month}</span> },
    { key: "basic", header: "Basic", align: "right", render: (pr) => <span className="font-mono">${Number(pr.basic_salary).toLocaleString()}</span> },
    { key: "net", header: "Net Salary", align: "right", render: (pr) => <span className="font-mono font-semibold">${Number(pr.net_salary).toLocaleString()}</span> },
    { key: "status", header: "Status", render: (pr) => <StatusBadge status={pr.status} variant="payroll" /> },
    { key: "actions", header: "", render: (pr) => (
      <Button variant="ghost" size="sm" onClick={() => handleDownloadPayslip(pr)} title="Download Payslip">
        <Download className="w-4 h-4" />
      </Button>
    )},
  ], []);

  const assetColumns: Column<Asset>[] = useMemo(() => [
    { key: "name", header: "Asset", render: (a) => <span className="font-medium">{a.name}</span> },
    { key: "type", header: "Type", render: (a) => <span className="capitalize">{a.type}</span> },
    { key: "asset_id", header: "Asset ID", render: (a) => <span className="text-muted-foreground font-mono text-xs">{a.asset_id}</span> },
    { key: "condition", header: "Condition", render: (a) => <span className="capitalize">{a.condition}</span> },
    { key: "status", header: "Status", render: (a) => <StatusBadge status={a.status} variant="asset" /> },
  ], []);

  const docColumns: Column<Document>[] = useMemo(() => [
    { key: "name", header: "Document", render: (d) => <span className="font-medium">{d.name}</span> },
    { key: "type", header: "Type", render: (d) => <span className="capitalize">{d.type}</span> },
    { key: "version", header: "Version", render: (d) => <>v{d.version}</> },
    { key: "status", header: "Status", render: (d) => <StatusBadge status={d.status} /> },
    { key: "date", header: "Uploaded", render: (d) => <span className="text-muted-foreground text-xs">{new Date(d.created_at).toLocaleDateString()}</span> },
  ], []);

  if (empLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  if (!currentEmployee) {
    return (
      <ErrorBoundary>
        <PageHeader title="My Portal" subtitle="Your self-service dashboard" />
        <Card>
          <CardContent className="py-12 text-center">
            <User className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="font-semibold text-lg mb-2">No Employee Record Found</h3>
            <p className="text-muted-foreground">Your account is not linked to an employee record. Please contact HR.</p>
          </CardContent>
        </Card>
      </ErrorBoundary>
    );
  }

  return (
    <ErrorBoundary>
      <PageHeader title="My Portal" subtitle="View and manage your personal information, leaves, payslips, and more" />

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard
          title="Leave Allowance"
          value={`${currentEmployee.allowed_leaves_per_month} days/mo`}
          icon={CalendarDays}
          color="info"
          delay={0}
        />
        <StatCard
          title="My Leave Requests"
          value={leaveResult?.total || 0}
          icon={CalendarDays}
          color="accent"
          delay={0.05}
        />
        <StatCard
          title="My Payslips"
          value={payrollResult?.total || 0}
          icon={DollarSign}
          color="success"
          delay={0.1}
        />
        <StatCard
          title="Assigned Assets"
          value={assetResult?.total || 0}
          icon={Package}
          color="primary"
          delay={0.15}
        />
      </div>

      {/* Tabs */}
      <Tabs defaultValue="profile">
        <TabsList className="mb-6">
          <TabsTrigger value="profile" className="gap-2"><User className="w-4 h-4" /> Profile</TabsTrigger>
          <TabsTrigger value="leave" className="gap-2"><CalendarDays className="w-4 h-4" /> Leave</TabsTrigger>
          <TabsTrigger value="payroll" className="gap-2"><DollarSign className="w-4 h-4" /> Payslips</TabsTrigger>
          <TabsTrigger value="assets" className="gap-2"><Package className="w-4 h-4" /> Assets</TabsTrigger>
          <TabsTrigger value="documents" className="gap-2"><FileText className="w-4 h-4" /> Documents</TabsTrigger>
        </TabsList>

        <TabsContent value="profile">
          <ProfileSection employee={currentEmployee} onSave={handleProfileSave} />
        </TabsContent>

        <TabsContent value="leave">
          <div className="flex justify-end mb-4">
            <Button onClick={() => setShowApply(true)} className="gap-2">
              <Plus className="w-4 h-4" /> Apply for Leave
            </Button>
          </div>
          <DataTable
            columns={leaveColumns}
            data={leaveData}
            keyExtractor={(lr) => lr.id}
            emptyMessage="No leave requests yet. Apply for leave to get started."
            pagination={{ page: leavePage, pageSize, total: leaveResult?.total || 0, onPageChange: setLeavePage }}
          />
        </TabsContent>

        <TabsContent value="payroll">
          <DataTable
            columns={payrollColumns}
            data={payrollData}
            keyExtractor={(pr) => pr.id}
            emptyMessage="No payslips available yet."
            pagination={{ page: payrollPage, pageSize, total: payrollResult?.total || 0, onPageChange: setPayrollPage }}
          />
        </TabsContent>

        <TabsContent value="assets">
          <DataTable
            columns={assetColumns}
            data={assetData}
            keyExtractor={(a) => a.id}
            emptyMessage="No assets assigned to you."
            pagination={{ page: assetPage, pageSize, total: assetResult?.total || 0, onPageChange: setAssetPage }}
          />
        </TabsContent>

        <TabsContent value="documents">
          <DataTable
            columns={docColumns}
            data={docData}
            keyExtractor={(d) => d.id}
            emptyMessage="No documents uploaded yet."
            pagination={{ page: docPage, pageSize, total: docResult?.total || 0, onPageChange: setDocPage }}
          />
        </TabsContent>
      </Tabs>

      <ApplyLeaveDialog
        open={showApply}
        onOpenChange={setShowApply}
        employeeId={currentEmployee.id}
      />
    </ErrorBoundary>
  );
}
