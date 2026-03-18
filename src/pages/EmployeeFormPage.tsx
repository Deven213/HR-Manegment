import { useState, useEffect, useCallback } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { employeeService } from "@/services/employeeService";
import { useDepartments, useEmployees } from "@/hooks/useSupabaseQuery";
import { supabase } from "@/integrations/supabase/client";
import PageHeader from "@/components/shared/PageHeader";
import { ErrorBoundary } from "@/components/shared/ErrorBoundary";
import LoadingSpinner from "@/components/shared/LoadingSpinner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { ArrowLeft, Save, Upload, User, Briefcase, DollarSign, FileText, Trash2 } from "lucide-react";
import type { Employee } from "@/types";

interface EmployeeFormData {
  name: string;
  email: string;
  employee_id: string;
  phone: string;
  address: string;
  date_of_birth: string;
  department_id: string;
  role: string;
  employment_type: string;
  joining_date: string;
  manager_id: string;
  salary: string;
  allowance_pct: string;
  allowed_leaves_per_month: string;
  leave_balance: string;
  status: string;
}

const defaultForm: EmployeeFormData = {
  name: "",
  email: "",
  employee_id: "",
  phone: "",
  address: "",
  date_of_birth: "",
  department_id: "",
  role: "Employee",
  employment_type: "Full-time",
  joining_date: new Date().toISOString().split("T")[0],
  manager_id: "",
  salary: "0",
  allowance_pct: "10",
  allowed_leaves_per_month: "2",
  leave_balance: "16",
  status: "active",
};

export default function EmployeeFormPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const isEdit = !!id;

  const { data: departments = [] } = useDepartments();
  const { data: allEmployees = [] } = useEmployees();
  const [form, setForm] = useState<EmployeeFormData>(defaultForm);
  const [documents, setDocuments] = useState<File[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Load employee for editing
  const { data: employee, isLoading: loadingEmployee } = useQuery({
    queryKey: ["employee-detail", id],
    queryFn: () => employeeService.getById(id!),
    enabled: isEdit,
  });

  useEffect(() => {
    if (employee && isEdit) {
      setForm({
        name: employee.name || "",
        email: employee.email || "",
        employee_id: employee.employee_id || "",
        phone: employee.phone || "",
        address: employee.address || "",
        date_of_birth: employee.date_of_birth || "",
        department_id: employee.department_id || "",
        role: employee.role || "Employee",
        employment_type: employee.employment_type || "Full-time",
        joining_date: employee.joining_date || "",
        manager_id: employee.manager_id || "",
        salary: String(employee.salary || 0),
        allowance_pct: String(employee.allowance_pct || 10),
        allowed_leaves_per_month: String(employee.allowed_leaves_per_month || 2),
        leave_balance: String(employee.leave_balance || 16),
        status: employee.status || "active",
      });
    }
  }, [employee, isEdit]);

  const updateField = useCallback((field: keyof EmployeeFormData, value: string) => {
    setForm(prev => ({ ...prev, [field]: value }));
  }, []);

  const handleSubmit = useCallback(async () => {
    if (!form.name || !form.email || !form.employee_id) {
      toast.error("Name, email, and employee ID are required");
      return;
    }

    setIsSubmitting(true);
    try {
      const payload: any = {
        name: form.name,
        email: form.email,
        employee_id: form.employee_id,
        phone: form.phone || null,
        address: form.address || null,
        date_of_birth: form.date_of_birth || null,
        department_id: form.department_id || null,
        role: form.role,
        employment_type: form.employment_type,
        joining_date: form.joining_date,
        manager_id: form.manager_id || null,
        salary: parseFloat(form.salary) || 0,
        allowance_pct: parseFloat(form.allowance_pct) || 10,
        allowed_leaves_per_month: parseInt(form.allowed_leaves_per_month) || 2,
        leave_balance: parseInt(form.leave_balance) || 16,
        status: form.status,
      };

      let employeeId: string;

      if (isEdit) {
        await employeeService.update(id!, payload);
        employeeId = id!;
        toast.success("Employee updated successfully");
      } else {
        const created = await employeeService.create(payload);
        employeeId = created.id;
        toast.success("Employee created successfully");
      }

      // Upload documents if any
      if (documents.length > 0) {
        for (const file of documents) {
          const filePath = `${employeeId}/${Date.now()}_${file.name}`;
          const { error: uploadError } = await supabase.storage
            .from("documents")
            .upload(filePath, file);
          if (uploadError) {
            toast.error(`Failed to upload ${file.name}`);
          }
        }
        if (documents.length > 0) toast.success(`${documents.length} document(s) uploaded`);
      }

      qc.invalidateQueries({ queryKey: ["employees"] });
      qc.invalidateQueries({ queryKey: ["employees_paginated"] });
      navigate("/employees");
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to save employee";
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  }, [form, documents, isEdit, id, navigate, qc]);

  const handleFileAdd = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setDocuments(prev => [...prev, ...Array.from(e.target.files!)]);
    }
  }, []);

  const removeFile = useCallback((index: number) => {
    setDocuments(prev => prev.filter((_, i) => i !== index));
  }, []);

  // Generate next employee ID for new employees
  useEffect(() => {
    if (!isEdit && allEmployees.length > 0 && !form.employee_id) {
      const empId = `EMP${String(allEmployees.length + 1).padStart(3, "0")}`;
      setForm(prev => ({ ...prev, employee_id: empId }));
    }
  }, [allEmployees, isEdit, form.employee_id]);

  if (isEdit && loadingEmployee) return <LoadingSpinner size="lg" />;

  // Filter out self from manager options
  const managerOptions = allEmployees.filter(e => e.id !== id);

  return (
    <ErrorBoundary>
      <div className="flex items-center gap-3 mb-6">
        <Button variant="ghost" size="icon" onClick={() => navigate("/employees")}>
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold">{isEdit ? "Edit Employee" : "Add New Employee"}</h1>
          <p className="text-sm text-muted-foreground">
            {isEdit ? `Editing ${employee?.name || ""}` : "Fill in all details to create a new employee record"}
          </p>
        </div>
      </div>

      <Tabs defaultValue="personal" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="personal"><User className="w-4 h-4 mr-1" /> Personal</TabsTrigger>
          <TabsTrigger value="employment"><Briefcase className="w-4 h-4 mr-1" /> Employment</TabsTrigger>
          <TabsTrigger value="salary"><DollarSign className="w-4 h-4 mr-1" /> Salary & Leave</TabsTrigger>
          <TabsTrigger value="documents"><FileText className="w-4 h-4 mr-1" /> Documents</TabsTrigger>
        </TabsList>

        {/* Personal Details */}
        <TabsContent value="personal">
          <Card>
            <CardHeader><CardTitle className="text-base">Personal Information</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Full Name <span className="text-destructive">*</span></Label>
                  <Input value={form.name} onChange={e => updateField("name", e.target.value)} placeholder="John Doe" />
                </div>
                <div className="space-y-2">
                  <Label>Email <span className="text-destructive">*</span></Label>
                  <Input type="email" value={form.email} onChange={e => updateField("email", e.target.value)} placeholder="john@company.com" />
                </div>
                <div className="space-y-2">
                  <Label>Phone</Label>
                  <Input value={form.phone} onChange={e => updateField("phone", e.target.value)} placeholder="+1 555-0000" />
                </div>
                <div className="space-y-2">
                  <Label>Date of Birth</Label>
                  <Input type="date" value={form.date_of_birth} onChange={e => updateField("date_of_birth", e.target.value)} />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <Label>Address</Label>
                  <Textarea value={form.address} onChange={e => updateField("address", e.target.value)} placeholder="Full address..." className="min-h-[80px]" />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Employment Details */}
        <TabsContent value="employment">
          <Card>
            <CardHeader><CardTitle className="text-base">Employment Details</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Employee ID <span className="text-destructive">*</span></Label>
                  <Input value={form.employee_id} onChange={e => updateField("employee_id", e.target.value)} placeholder="EMP001" />
                </div>
                <div className="space-y-2">
                  <Label>Department</Label>
                  <Select value={form.department_id || "none"} onValueChange={v => updateField("department_id", v === "none" ? "" : v)}>
                    <SelectTrigger><SelectValue placeholder="Select department" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">No Department</SelectItem>
                      {departments.map(d => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Role / Designation</Label>
                  <Input value={form.role} onChange={e => updateField("role", e.target.value)} placeholder="Software Engineer" />
                </div>
                <div className="space-y-2">
                  <Label>Employment Type</Label>
                  <Select value={form.employment_type} onValueChange={v => updateField("employment_type", v)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Full-time">Full-time</SelectItem>
                      <SelectItem value="Part-time">Part-time</SelectItem>
                      <SelectItem value="Contract">Contract</SelectItem>
                      <SelectItem value="Intern">Intern</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Joining Date</Label>
                  <Input type="date" value={form.joining_date} onChange={e => updateField("joining_date", e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label>Reporting Manager</Label>
                  <Select value={form.manager_id || "none"} onValueChange={v => updateField("manager_id", v === "none" ? "" : v)}>
                    <SelectTrigger><SelectValue placeholder="Select manager" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">No Manager</SelectItem>
                      {managerOptions.map(e => <SelectItem key={e.id} value={e.id}>{e.name} ({e.employee_id})</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Status</Label>
                  <Select value={form.status} onValueChange={v => updateField("status", v)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="inactive">Inactive</SelectItem>
                      <SelectItem value="on_leave">On Leave</SelectItem>
                      <SelectItem value="terminated">Terminated</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Salary & Leave */}
        <TabsContent value="salary">
          <Card>
            <CardHeader><CardTitle className="text-base">Salary & Leave Configuration</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Base Salary (Monthly)</Label>
                  <Input type="number" value={form.salary} onChange={e => updateField("salary", e.target.value)} min={0} />
                </div>
                <div className="space-y-2">
                  <Label>Allowance Percentage (%)</Label>
                  <Input type="number" value={form.allowance_pct} onChange={e => updateField("allowance_pct", e.target.value)} min={0} max={100} />
                </div>
                <div className="space-y-2">
                  <Label>Allowed Leaves Per Month</Label>
                  <Input type="number" value={form.allowed_leaves_per_month} onChange={e => updateField("allowed_leaves_per_month", e.target.value)} min={0} />
                </div>
                <div className="space-y-2">
                  <Label>Annual Leave Balance</Label>
                  <Input type="number" value={form.leave_balance} onChange={e => updateField("leave_balance", e.target.value)} min={0} />
                </div>
              </div>
              <div className="p-4 bg-muted/50 rounded-lg space-y-2">
                <h4 className="font-semibold text-sm">Calculated Compensation</h4>
                <div className="grid grid-cols-3 gap-4 text-sm">
                  <div>
                    <p className="text-muted-foreground">Base Salary</p>
                    <p className="font-medium">${Number(form.salary).toLocaleString()}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Allowances ({form.allowance_pct}%)</p>
                    <p className="font-medium">${Math.round(Number(form.salary) * Number(form.allowance_pct) / 100).toLocaleString()}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Total CTC (Monthly)</p>
                    <p className="font-bold text-primary">${Math.round(Number(form.salary) * (1 + Number(form.allowance_pct) / 100)).toLocaleString()}</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Documents */}
        <TabsContent value="documents">
          <Card>
            <CardHeader><CardTitle className="text-base">Upload Documents</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">Upload ID proofs, certificates, offer letters, and other important documents.</p>
              <div className="border-2 border-dashed border-border rounded-lg p-8 text-center">
                <Upload className="w-10 h-10 mx-auto text-muted-foreground mb-3" />
                <p className="text-sm font-medium mb-2">Drop files here or click to browse</p>
                <p className="text-xs text-muted-foreground mb-4">PDF, JPG, PNG up to 10MB each</p>
                <Input
                  type="file"
                  multiple
                  accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                  onChange={handleFileAdd}
                  className="max-w-xs mx-auto"
                />
              </div>
              {documents.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-sm font-semibold">Selected Files ({documents.length})</h4>
                  {documents.map((file, i) => (
                    <div key={i} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                      <div className="flex items-center gap-2">
                        <FileText className="w-4 h-4 text-muted-foreground" />
                        <span className="text-sm">{file.name}</span>
                        <span className="text-xs text-muted-foreground">({(file.size / 1024).toFixed(1)} KB)</span>
                      </div>
                      <Button size="icon" variant="ghost" onClick={() => removeFile(i)}>
                        <Trash2 className="w-4 h-4 text-destructive" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Action Bar */}
      <div className="flex justify-end gap-3 mt-6 pt-4 border-t">
        <Button variant="outline" onClick={() => navigate("/employees")}>Cancel</Button>
        <Button onClick={handleSubmit} disabled={isSubmitting}>
          <Save className="w-4 h-4 mr-2" />
          {isSubmitting ? "Saving..." : isEdit ? "Update Employee" : "Create Employee"}
        </Button>
      </div>
    </ErrorBoundary>
  );
}
