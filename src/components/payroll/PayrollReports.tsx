import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { usePayrollRecords } from "@/hooks/useSupabaseQuery";
import { useTransactions } from "@/hooks/usePayrollExtended";
import { FileSpreadsheet, FileText, Download, Loader2 } from "lucide-react";
import { toast } from "sonner";

export default function PayrollReports() {
  const [reportType, setReportType] = useState("all");
  const { data: payrollRecords } = usePayrollRecords();
  const { data: txnData } = useTransactions({ page: 1, pageSize: 100 });

  const filteredRecords = (payrollRecords || []).filter(r => {
    if (reportType === "paid") return r.status === "paid";
    if (reportType === "pending") return r.status === "pending";
    return true;
  });

  const transactions = txnData?.data || [];
  const failedTxns = transactions.filter((t: any) => t.status === "failed");

  const handleExportCSV = () => {
    const headers = ["Employee", "Month", "Basic Salary", "Allowances", "Bonus", "Deductions", "Net Salary", "Status", "Payment Date"];
    const rows = filteredRecords.map(r => [
      r.employees?.name || "—",
      r.month,
      r.basic_salary,
      r.allowances,
      r.bonus,
      r.deductions,
      r.net_salary,
      r.status,
      r.payment_date || "—",
    ]);

    const csv = [headers.join(","), ...rows.map(r => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `payroll-report-${reportType}-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("CSV report downloaded");
  };

  const handleExportPDF = () => {
    const content = `
PAYROLL REPORT
Generated: ${new Date().toLocaleString()}
Filter: ${reportType === "all" ? "All Records" : reportType === "paid" ? "Paid Only" : "Pending Only"}
${"=".repeat(80)}

${filteredRecords.map(r => `
Employee:      ${r.employees?.name || "—"}
Month:         ${r.month}
Basic Salary:  $${Number(r.basic_salary).toLocaleString()}
Allowances:    $${Number(r.allowances).toLocaleString()}
Bonus:         $${Number(r.bonus).toLocaleString()}
Deductions:    -$${Number(r.deductions).toLocaleString()}
Net Salary:    $${Number(r.net_salary).toLocaleString()}
Status:        ${r.status.toUpperCase()}
Payment Date:  ${r.payment_date || "Pending"}
${"-".repeat(40)}
`).join("")}

SUMMARY
${"=".repeat(80)}
Total Records:    ${filteredRecords.length}
Total Net Salary: $${filteredRecords.reduce((s, r) => s + Number(r.net_salary), 0).toLocaleString()}
Paid:             ${filteredRecords.filter(r => r.status === "paid").length}
Pending:          ${filteredRecords.filter(r => r.status === "pending").length}

${failedTxns.length > 0 ? `
FAILED TRANSACTIONS
${"=".repeat(80)}
${failedTxns.map((t: any) => `${t.employees?.name || "—"} | $${Number(t.amount).toLocaleString()} | Ref: ${t.transaction_ref} | ${t.failure_reason || "Unknown"}`).join("\n")}
` : ""}
    `.trim();

    const blob = new Blob([content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `payroll-report-${reportType}-${new Date().toISOString().split("T")[0]}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Report downloaded");
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold flex items-center gap-2">
          <FileText className="w-5 h-5 text-primary" />
          Payroll Reports
        </h3>
        <div className="flex items-center gap-2">
          <Select value={reportType} onValueChange={setReportType}>
            <SelectTrigger className="w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Records</SelectItem>
              <SelectItem value="paid">Paid Only</SelectItem>
              <SelectItem value="pending">Pending Only</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="border rounded-lg p-4 space-y-2">
          <h4 className="font-medium">Summary</h4>
          <div className="text-2xl font-bold font-mono">${filteredRecords.reduce((s, r) => s + Number(r.net_salary), 0).toLocaleString()}</div>
          <div className="text-sm text-muted-foreground">{filteredRecords.length} records</div>
        </div>
        <div className="border rounded-lg p-4 space-y-2">
          <h4 className="font-medium text-success">Paid</h4>
          <div className="text-2xl font-bold font-mono text-success">
            ${filteredRecords.filter(r => r.status === "paid").reduce((s, r) => s + Number(r.net_salary), 0).toLocaleString()}
          </div>
          <div className="text-sm text-muted-foreground">{filteredRecords.filter(r => r.status === "paid").length} records</div>
        </div>
        <div className="border rounded-lg p-4 space-y-2">
          <h4 className="font-medium text-warning">Pending</h4>
          <div className="text-2xl font-bold font-mono text-warning">
            ${filteredRecords.filter(r => r.status === "pending").reduce((s, r) => s + Number(r.net_salary), 0).toLocaleString()}
          </div>
          <div className="text-sm text-muted-foreground">{filteredRecords.filter(r => r.status === "pending").length} records</div>
        </div>
      </div>

      {failedTxns.length > 0 && (
        <div className="border border-destructive/30 rounded-lg p-4 bg-destructive/5">
          <h4 className="font-medium text-destructive mb-2">Failed Transactions ({failedTxns.length})</h4>
          <div className="space-y-1 text-sm">
            {failedTxns.slice(0, 5).map((t: any) => (
              <div key={t.id} className="flex justify-between">
                <span>{t.employees?.name || "—"}</span>
                <span className="font-mono">${Number(t.amount).toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex gap-2">
        <Button variant="outline" className="gap-2" onClick={handleExportCSV}>
          <FileSpreadsheet className="w-4 h-4" />
          Export CSV
        </Button>
        <Button variant="outline" className="gap-2" onClick={handleExportPDF}>
          <Download className="w-4 h-4" />
          Export Report (TXT)
        </Button>
      </div>
    </div>
  );
}
