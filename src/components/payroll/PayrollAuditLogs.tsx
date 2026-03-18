import { useState } from "react";
import { useAuditLogs } from "@/hooks/usePayrollExtended";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { ScrollText, ChevronDown, ChevronRight } from "lucide-react";

export default function PayrollAuditLogs() {
  const [entityFilter, setEntityFilter] = useState<string>("all");
  const [page, setPage] = useState(1);
  const [expandedRow, setExpandedRow] = useState<string | null>(null);

  const { data, isLoading } = useAuditLogs({
    page,
    pageSize: 25,
    entity_type: entityFilter === "all" ? undefined : entityFilter,
  });

  const logs = data?.data || [];
  const total = data?.total || 0;

  const getActionLabel = (action: string) => {
    const labels: Record<string, string> = {
      PAYROLL_RUN: "Payroll Run",
      PAYMENT_PROCESSED: "Payment Processed",
      PAYMENT_MARKED_PAID: "Marked as Paid",
      BULK_PAY: "Bulk Pay",
      BULK_TRANSFER: "Bulk Transfer",
      SALARY_UPDATED: "Salary Updated",
      PAYSLIP_UPDATED: "Payslip Updated",
      BANK_DETAILS_ADDED: "Bank Details Added",
      BANK_DETAILS_UPDATED: "Bank Details Updated",
      OTP_GENERATED: "OTP Generated",
      OTP_VERIFIED: "OTP Verified",
      PAYROLL_RECORD_DELETED: "Record Deleted",
    };
    return labels[action] || action;
  };

  const getActionColor = (action: string) => {
    if (action.includes("PAID") || action.includes("SUCCESS") || action === "OTP_VERIFIED") return "badge-success";
    if (action.includes("DELETE") || action.includes("FAILED")) return "badge-destructive";
    if (action.includes("UPDATE") || action.includes("SALARY")) return "badge-warning";
    return "badge-info";
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold flex items-center gap-2">
          <ScrollText className="w-5 h-5 text-primary" />
          Payroll Audit Trail
        </h3>
        <Select value={entityFilter} onValueChange={setEntityFilter}>
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Actions</SelectItem>
            <SelectItem value="payroll">Payroll</SelectItem>
            <SelectItem value="payroll_record">Records</SelectItem>
            <SelectItem value="transaction">Transactions</SelectItem>
            <SelectItem value="bank_details">Bank Details</SelectItem>
            <SelectItem value="employee">Salary Changes</SelectItem>
            <SelectItem value="otp">OTP</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="border rounded-lg overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-8"></TableHead>
              <TableHead>Action</TableHead>
              <TableHead>Performed By</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Date & Time</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">Loading...</TableCell></TableRow>
            ) : logs.length === 0 ? (
              <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">No audit logs found</TableCell></TableRow>
            ) : (
              logs.map((log: any) => (
                <>
                  <TableRow key={log.id} className="cursor-pointer" onClick={() => setExpandedRow(expandedRow === log.id ? null : log.id)}>
                    <TableCell>
                      {expandedRow === log.id ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                    </TableCell>
                    <TableCell>
                      <span className={getActionColor(log.action)}>
                        {getActionLabel(log.action)}
                      </span>
                    </TableCell>
                    <TableCell className="font-medium">{log.actor_name || "System"}</TableCell>
                    <TableCell className="text-sm text-muted-foreground capitalize">{log.actor_role || "—"}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {new Date(log.created_at).toLocaleString()}
                    </TableCell>
                  </TableRow>
                  {expandedRow === log.id && log.details && Object.keys(log.details).length > 0 && (
                    <TableRow key={`${log.id}-details`}>
                      <TableCell></TableCell>
                      <TableCell colSpan={4}>
                        <div className="p-3 rounded-lg bg-muted/50 text-sm space-y-1">
                          {Object.entries(log.details).map(([k, v]) => (
                            <div key={k} className="flex gap-2">
                              <span className="text-muted-foreground capitalize">{k.replace(/_/g, " ")}:</span>
                              <span className="font-mono">{typeof v === "object" ? JSON.stringify(v) : String(v)}</span>
                            </div>
                          ))}
                        </div>
                      </TableCell>
                    </TableRow>
                  )}
                </>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {total > 25 && (
        <div className="flex justify-center gap-2">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</Button>
          <span className="text-sm text-muted-foreground py-2">Page {page}</span>
          <Button variant="outline" size="sm" disabled={logs.length < 25} onClick={() => setPage(p => p + 1)}>Next</Button>
        </div>
      )}
    </div>
  );
}
