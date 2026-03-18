import { useState, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import PageHeader from "@/components/shared/PageHeader";
import StatusBadge from "@/components/shared/StatusBadge";
import { EmployeesPageSkeleton } from "@/components/shared/skeletons";
import SearchInput from "@/components/shared/SearchInput";
import DataTable, { type Column } from "@/components/shared/DataTable";
import { ErrorBoundary } from "@/components/shared/ErrorBoundary";
import { usePaginatedEmployees, useCreateEmployee, useDepartments } from "@/hooks/useSupabaseQuery";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Mail, Phone, MapPin, Building2 } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { isHROrAdmin } from "@/types";
import type { Employee } from "@/types";

// ── Add Employee Dialog ────────────────────────────────
interface AddEmployeeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  departments: { id: string; name: string }[];
  totalCount: number;
}

function AddEmployeeDialog({ open, onOpenChange, departments, totalCount }: AddEmployeeDialogProps) {
  const createEmployee = useCreateEmployee();
  const [form, setForm] = useState({ name: "", email: "", phone: "", department_id: "", role: "", employment_type: "Full-time" });

  const handleSubmit = useCallback(async () => {
    if (!form.name || !form.email) {
      toast.error("Name and email are required");
      return;
    }
    const empId = `EMP${String(totalCount + 1).padStart(3, "0")}`;
    try {
      await createEmployee.mutateAsync({
        name: form.name,
        email: form.email,
        employee_id: empId,
        phone: form.phone || undefined,
        department_id: form.department_id || undefined,
        role: form.role || "Employee",
        employment_type: form.employment_type,
      });
      toast.success("Employee added successfully");
      onOpenChange(false);
      setForm({ name: "", email: "", phone: "", department_id: "", role: "", employment_type: "Full-time" });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to add employee";
      toast.error(message);
    }
  }, [form, totalCount, createEmployee, onOpenChange]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add New Employee</DialogTitle>
          <DialogDescription>Fill in the details to create a new employee record.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Full Name</Label>
              <Input placeholder="John Doe" value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} />
            </div>
            <div className="space-y-2">
              <Label>Email</Label>
              <Input type="email" placeholder="john@company.com" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} />
            </div>
            <div className="space-y-2">
              <Label>Phone</Label>
              <Input placeholder="+1 555-0000" value={form.phone} onChange={e => setForm(p => ({ ...p, phone: e.target.value }))} />
            </div>
            <div className="space-y-2">
              <Label>Department</Label>
              <Select value={form.department_id} onValueChange={v => setForm(p => ({ ...p, department_id: v }))}>
                <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>
                  {departments.map((d) => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Role</Label>
              <Input placeholder="Software Engineer" value={form.role} onChange={e => setForm(p => ({ ...p, role: e.target.value }))} />
            </div>
            <div className="space-y-2">
              <Label>Employment Type</Label>
              <Select value={form.employment_type} onValueChange={v => setForm(p => ({ ...p, employment_type: v }))}>
                <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Full-time">Full-time</SelectItem>
                  <SelectItem value="Part-time">Part-time</SelectItem>
                  <SelectItem value="Contract">Contract</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-4">
            <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button onClick={handleSubmit} disabled={createEmployee.isPending}>
              {createEmployee.isPending ? "Adding..." : "Add Employee"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ── Employee Profile Dialog ────────────────────────────
interface EmployeeProfileDialogProps {
  employee: Employee | null;
  onClose: () => void;
}

function EmployeeProfileDialog({ employee, onClose }: EmployeeProfileDialogProps) {
  if (!employee) return null;
  return (
    <Dialog open={!!employee} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Employee Profile</DialogTitle>
          <DialogDescription>View details for {employee.name}</DialogDescription>
        </DialogHeader>
        <div className="space-y-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xl font-semibold">
              {employee.name.split(" ").map(n => n[0]).join("")}
            </div>
            <div>
              <h3 className="text-lg font-semibold">{employee.name}</h3>
              <p className="text-muted-foreground">{employee.role} • {employee.departments?.name || "—"}</p>
              <StatusBadge status={employee.status} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="flex items-center gap-2 text-sm"><Mail className="w-4 h-4 text-muted-foreground" />{employee.email}</div>
            <div className="flex items-center gap-2 text-sm"><Phone className="w-4 h-4 text-muted-foreground" />{employee.phone || "—"}</div>
            <div className="flex items-center gap-2 text-sm"><MapPin className="w-4 h-4 text-muted-foreground" />{employee.address || "—"}</div>
            <div className="flex items-center gap-2 text-sm"><Building2 className="w-4 h-4 text-muted-foreground" />{employee.employment_type}</div>
          </div>
          <div className="grid grid-cols-2 gap-4 p-4 bg-muted/50 rounded-lg">
            <div><p className="text-xs text-muted-foreground">Employee ID</p><p className="font-mono text-sm font-medium">{employee.employee_id}</p></div>
            <div><p className="text-xs text-muted-foreground">Joining Date</p><p className="text-sm font-medium">{employee.joining_date}</p></div>
            <div><p className="text-xs text-muted-foreground">Date of Birth</p><p className="text-sm font-medium">{employee.date_of_birth || "—"}</p></div>
            <div><p className="text-xs text-muted-foreground">Salary</p><p className="text-sm font-medium">${Number(employee.salary).toLocaleString()}</p></div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ── Main Page ──────────────────────────────────────────
export default function EmployeesPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const canManage = isHROrAdmin(user?.role);
  const { data: departments = [] } = useDepartments();

  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const pageSize = 20;
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
  const [showAddDialog, setShowAddDialog] = useState(false);

  // Reset page when filters change
  const handleSearchChange = useCallback((v: string) => { setSearch(v); setPage(1); }, []);
  const handleDeptChange = useCallback((v: string) => { setDeptFilter(v); setPage(1); }, []);
  const handleStatusChange = useCallback((v: string) => { setStatusFilter(v); setPage(1); }, []);

  const { data: result, isLoading } = usePaginatedEmployees({ page, pageSize, search });

  const employees = result?.data || [];
  const total = result?.total || 0;

  // Client-side filtering for dept/status (backend search handles text)
  const filtered = useMemo(() =>
    employees.filter((e) => {
      const matchesDept = deptFilter === "all" || e.departments?.name === deptFilter;
      const matchesStatus = statusFilter === "all" || e.status === statusFilter;
      return matchesDept && matchesStatus;
    }),
    [employees, deptFilter, statusFilter]
  );

  const deptNames = useMemo(() =>
    [...new Set(employees.map(e => e.departments?.name).filter(Boolean))],
    [employees]
  );

  const columns: Column<Employee>[] = useMemo(() => [
    {
      key: "name", header: "Employee",
      render: (emp) => (
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-medium flex-shrink-0">
            {emp.name.split(" ").map(n => n[0]).join("")}
          </div>
          <div>
            <p className="font-medium">{emp.name}</p>
            <p className="text-xs text-muted-foreground">{emp.email}</p>
          </div>
        </div>
      ),
    },
    { key: "id", header: "ID", render: (emp) => <span className="font-mono text-xs">{emp.employee_id}</span> },
    { key: "dept", header: "Department", render: (emp) => <>{emp.departments?.name || "—"}</> },
    { key: "role", header: "Role", render: (emp) => <>{emp.role}</> },
    { key: "type", header: "Type", render: (emp) => <>{emp.employment_type}</> },
    { key: "status", header: "Status", render: (emp) => <StatusBadge status={emp.status} /> },
    { key: "actions", header: "Actions", render: (emp) => (
      <div className="flex gap-1">
        <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); setSelectedEmployee(emp); }}>View</Button>
        {canManage && <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); navigate(`/employees/${emp.id}/edit`); }}>Edit</Button>}
      </div>
    )},
  ], []);

  if (isLoading && !result) return <EmployeesPageSkeleton />;

  return (
    <ErrorBoundary>
      <PageHeader
        title="Employees"
        subtitle={`${total.toLocaleString()} total employees`}
        action={canManage ? { label: "Add Employee", icon: Plus, onClick: () => navigate("/employees/new") } : undefined}
      />

      <div className="flex flex-wrap gap-3 mb-6">
        <SearchInput value={search} onChange={handleSearchChange} placeholder="Search employees..." />
        <Select value={deptFilter} onValueChange={handleDeptChange}>
          <SelectTrigger className="w-[180px]"><SelectValue placeholder="Department" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Departments</SelectItem>
            {deptNames.map((d) => <SelectItem key={d} value={d!}>{d}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={handleStatusChange}>
          <SelectTrigger className="w-[140px]"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="inactive">Inactive</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <DataTable
        columns={columns}
        data={filtered}
        keyExtractor={(emp) => emp.id}
        emptyMessage="No employees found"
        pagination={{
          page,
          pageSize,
          total,
          onPageChange: setPage,
        }}
      />

      <EmployeeProfileDialog employee={selectedEmployee} onClose={() => setSelectedEmployee(null)} />
      <AddEmployeeDialog open={showAddDialog} onOpenChange={setShowAddDialog} departments={departments} totalCount={total} />
    </ErrorBoundary>
  );
}
