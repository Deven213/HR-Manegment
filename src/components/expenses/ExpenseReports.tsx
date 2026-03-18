import { useState } from "react";
import { useExpenseSummary } from "@/hooks/useExpenses";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";

const TYPE_LABELS: Record<string, string> = {
  travel: "Travel",
  food: "Food",
  office_purchase: "Office Purchase",
  client_meeting: "Client Meeting",
  other: "Other",
};

const STATUS_LABELS: Record<string, string> = {
  submitted: "Submitted",
  under_review: "Under Review",
  approved: "Approved",
  reimbursed: "Reimbursed",
  rejected: "Rejected",
};

export default function ExpenseReports() {
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const params: Record<string, string> = {};
  if (dateFrom) params.date_from = dateFrom;
  if (dateTo) params.date_to = dateTo;

  const { data: summary, isLoading } = useExpenseSummary(params);

  const handleExportCSV = () => {
    if (!summary) return;
    const lines = ["Category,Count,Amount"];
    summary.by_type.forEach(t => {
      lines.push(`${TYPE_LABELS[t.type] || t.type},${t.count},$${t.amount.toLocaleString()}`);
    });
    lines.push("");
    lines.push("Status,Count,Amount");
    summary.by_status.forEach(s => {
      lines.push(`${STATUS_LABELS[s.status] || s.status},${s.count},$${s.amount.toLocaleString()}`);
    });
    lines.push("");
    lines.push(`Total Claims,${summary.total_claims},$${summary.total_amount.toLocaleString()}`);
    lines.push(`Approved,,,$${summary.approved_amount.toLocaleString()}`);
    lines.push(`Reimbursed,,,$${summary.reimbursed_amount.toLocaleString()}`);

    const blob = new Blob([lines.join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `expense-report-${dateFrom || "all"}-${dateTo || "all"}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Date filters */}
      <div className="flex flex-wrap items-end gap-4">
        <div className="space-y-1.5">
          <Label>From Date</Label>
          <Input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label>To Date</Label>
          <Input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
        </div>
        <Button variant="outline" className="gap-2" onClick={handleExportCSV} disabled={!summary}>
          <Download className="w-4 h-4" /> Export CSV
        </Button>
      </div>

      {isLoading || !summary ? (
        <p className="text-muted-foreground">Loading...</p>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* By Type */}
          <Card>
            <CardHeader><CardTitle className="text-base">By Expense Type</CardTitle></CardHeader>
            <CardContent>
              <div className="space-y-3">
                {summary.by_type.map((t) => (
                  <div key={t.type} className="flex items-center justify-between text-sm">
                    <span>{TYPE_LABELS[t.type] || t.type}</span>
                    <div className="flex items-center gap-4">
                      <span className="text-muted-foreground">{t.count} claims</span>
                      <span className="font-mono font-medium w-24 text-right">${t.amount.toLocaleString()}</span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* By Status */}
          <Card>
            <CardHeader><CardTitle className="text-base">By Status</CardTitle></CardHeader>
            <CardContent>
              <div className="space-y-3">
                {summary.by_status.map((s) => (
                  <div key={s.status} className="flex items-center justify-between text-sm">
                    <span>{STATUS_LABELS[s.status] || s.status}</span>
                    <div className="flex items-center gap-4">
                      <span className="text-muted-foreground">{s.count} claims</span>
                      <span className="font-mono font-medium w-24 text-right">${s.amount.toLocaleString()}</span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Summary Totals */}
          <Card className="lg:col-span-2">
            <CardHeader><CardTitle className="text-base">Summary</CardTitle></CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                <div>
                  <div className="text-2xl font-bold">{summary.total_claims}</div>
                  <div className="text-xs text-muted-foreground">Total Claims</div>
                </div>
                <div>
                  <div className="text-2xl font-bold font-mono">${summary.total_amount.toLocaleString()}</div>
                  <div className="text-xs text-muted-foreground">Total Amount</div>
                </div>
                <div>
                  <div className="text-2xl font-bold font-mono text-green-600">${summary.approved_amount.toLocaleString()}</div>
                  <div className="text-xs text-muted-foreground">Approved</div>
                </div>
                <div>
                  <div className="text-2xl font-bold font-mono text-emerald-600">${summary.reimbursed_amount.toLocaleString()}</div>
                  <div className="text-xs text-muted-foreground">Reimbursed</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
