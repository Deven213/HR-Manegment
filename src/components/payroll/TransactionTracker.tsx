import { useState } from "react";
import { useTransactions } from "@/hooks/usePayrollExtended";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import StatusBadge from "@/components/shared/StatusBadge";
import { ArrowUpDown, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function TransactionTracker() {
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [page, setPage] = useState(1);
  const { data, isLoading, refetch } = useTransactions({
    page,
    pageSize: 20,
    status: statusFilter === "all" ? undefined : statusFilter,
  });

  const transactions = data?.data || [];
  const total = data?.total || 0;

  const getStatusColor = (status: string) => {
    switch (status) {
      case "success": return "badge-success";
      case "failed": return "badge-destructive";
      case "processing": return "badge-info";
      case "pending": return "badge-warning";
      default: return "badge-info";
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold flex items-center gap-2">
          <ArrowUpDown className="w-5 h-5 text-primary" />
          Transaction Status
        </h3>
        <div className="flex items-center gap-2">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="processing">Processing</SelectItem>
              <SelectItem value="success">Success</SelectItem>
              <SelectItem value="failed">Failed</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" size="icon" onClick={() => refetch()}>
            <RefreshCw className="w-4 h-4" />
          </Button>
        </div>
      </div>

      <div className="border rounded-lg overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Employee</TableHead>
              <TableHead>Txn Ref</TableHead>
              <TableHead>Bank</TableHead>
              <TableHead>Account</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Date</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">Loading...</TableCell></TableRow>
            ) : transactions.length === 0 ? (
              <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">No transactions found</TableCell></TableRow>
            ) : (
              transactions.map((txn: any) => (
                <TableRow key={txn.id}>
                  <TableCell className="font-medium">{txn.employees?.name || "—"}</TableCell>
                  <TableCell className="font-mono text-xs">{txn.transaction_ref || "—"}</TableCell>
                  <TableCell>{txn.bank_name || "—"}</TableCell>
                  <TableCell className="font-mono">{txn.account_number_masked || "—"}</TableCell>
                  <TableCell className="text-right font-mono font-semibold">${Number(txn.amount).toLocaleString()}</TableCell>
                  <TableCell>
                    <span className={getStatusColor(txn.status)}>
                      {txn.status === "success" ? "✓ Success" : txn.status === "failed" ? "✗ Failed" : txn.status === "processing" ? "⟳ Processing" : "⏳ Pending"}
                    </span>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {new Date(txn.created_at).toLocaleDateString()}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {total > 20 && (
        <div className="flex justify-center gap-2">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</Button>
          <span className="text-sm text-muted-foreground py-2">Page {page}</span>
          <Button variant="outline" size="sm" disabled={transactions.length < 20} onClick={() => setPage(p => p + 1)}>Next</Button>
        </div>
      )}
    </div>
  );
}
