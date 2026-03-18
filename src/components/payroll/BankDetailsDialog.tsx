import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { useEmployees } from "@/hooks/useSupabaseQuery";
import { useBankDetails, useSaveBankDetails } from "@/hooks/usePayrollExtended";
import { Building2, CreditCard, Shield } from "lucide-react";

interface Props {
  open: boolean;
  onClose: () => void;
}

export default function BankDetailsDialog({ open, onClose }: Props) {
  const { data: employees } = useEmployees();
  const saveBankDetails = useSaveBankDetails();
  const [selectedEmployee, setSelectedEmployee] = useState("");
  const { data: bankData, isLoading: bankLoading } = useBankDetails(selectedEmployee || undefined);

  const [form, setForm] = useState({
    bank_name: "",
    account_number: "",
    ifsc_code: "",
    account_holder_name: "",
  });

  const handleEmployeeSelect = (empId: string) => {
    setSelectedEmployee(empId);
  };

  // When bank data loads, populate form
  const currentBank = bankData?.data;

  const handleLoadExisting = () => {
    if (currentBank) {
      setForm({
        bank_name: currentBank.bank_name || "",
        account_number: currentBank.account_number || "",
        ifsc_code: currentBank.ifsc_code || "",
        account_holder_name: currentBank.account_holder_name || "",
      });
    }
  };

  const handleSave = async () => {
    if (!selectedEmployee) return;
    if (!form.bank_name || !form.account_number || !form.ifsc_code || !form.account_holder_name) {
      toast.error("All fields are required");
      return;
    }
    try {
      await saveBankDetails.mutateAsync({
        employee_id: selectedEmployee,
        ...form,
      });
      toast.success("Bank details saved successfully");
      setForm({ bank_name: "", account_number: "", ifsc_code: "", account_holder_name: "" });
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Building2 className="w-5 h-5 text-primary" />
            Bank Account Management
          </DialogTitle>
          <DialogDescription>
            Manage employee bank details for salary transfers
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label>Employee</Label>
            <Select value={selectedEmployee} onValueChange={handleEmployeeSelect}>
              <SelectTrigger>
                <SelectValue placeholder="Select employee" />
              </SelectTrigger>
              <SelectContent>
                {employees?.map(emp => (
                  <SelectItem key={emp.id} value={emp.id}>{emp.name} ({emp.employee_id})</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {selectedEmployee && (
            <>
              {bankLoading && <p className="text-sm text-muted-foreground">Loading bank details...</p>}
              {currentBank && (
                <div className="p-3 rounded-lg bg-success/10 border border-success/20 flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm">
                    <Shield className="w-4 h-4 text-success" />
                    <span>Bank details on file: {currentBank.bank_name} (****{currentBank.account_number?.slice(-4)})</span>
                  </div>
                  <Button variant="ghost" size="sm" onClick={handleLoadExisting}>Edit</Button>
                </div>
              )}

              <div className="space-y-2">
                <Label>Account Holder Name</Label>
                <Input value={form.account_holder_name} onChange={(e) => setForm(f => ({ ...f, account_holder_name: e.target.value }))} placeholder="Full name as per bank records" />
              </div>

              <div className="space-y-2">
                <Label>Bank Name</Label>
                <Input value={form.bank_name} onChange={(e) => setForm(f => ({ ...f, bank_name: e.target.value }))} placeholder="e.g. State Bank of India" />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="flex items-center gap-1">
                    <CreditCard className="w-3.5 h-3.5" />
                    Account Number
                  </Label>
                  <Input value={form.account_number} onChange={(e) => setForm(f => ({ ...f, account_number: e.target.value }))} placeholder="Account number" />
                </div>
                <div className="space-y-2">
                  <Label>IFSC Code</Label>
                  <Input value={form.ifsc_code} onChange={(e) => setForm(f => ({ ...f, ifsc_code: e.target.value.toUpperCase() }))} placeholder="e.g. SBIN0001234" />
                </div>
              </div>
            </>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Close</Button>
          <Button onClick={handleSave} disabled={!selectedEmployee || saveBankDetails.isPending}>
            {saveBankDetails.isPending ? "Saving..." : "Save Bank Details"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
