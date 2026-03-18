import { useState, useRef } from "react";
import { useExpense, useExpenseMutations } from "@/hooks/useExpenses";
import { useAuth } from "@/contexts/AuthContext";
import { isHROrAdmin } from "@/types";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Check, X, Banknote, Upload, FileText, Download, Loader2 } from "lucide-react";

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

interface Props {
  expenseId: string | null;
  onClose: () => void;
}

export default function ExpenseDetailDialog({ expenseId, onClose }: Props) {
  const { user } = useAuth();
  const canManage = isHROrAdmin(user?.role);
  const isManagerOrAbove = user?.role === "manager" || user?.role === "director" || canManage;

  const { data: expense, isLoading } = useExpense(expenseId);
  const { approveExpense, rejectExpense, reimburseExpense, uploadReceipt } = useExpenseMutations();
  const [comment, setComment] = useState("");
  const [rejectReason, setRejectReason] = useState("");
  const [showReject, setShowReject] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleUploadReceipt = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !expenseId) return;
    setUploading(true);

    try {
      const filePath = `${expenseId}/${Date.now()}_${file.name}`;
      const { error: uploadErr } = await supabase.storage.from("expense-receipts").upload(filePath, file);
      if (uploadErr) throw uploadErr;

      uploadReceipt.mutate({
        expenseId,
        file_name: file.name,
        file_path: filePath,
        file_size: `${(file.size / 1024).toFixed(1)} KB`,
        file_type: file.type,
      });
    } catch (err: any) {
      console.error("Upload failed:", err.message);
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleDownloadReceipt = async (filePath: string, fileName: string) => {
    const { data } = await supabase.storage.from("expense-receipts").createSignedUrl(filePath, 60);
    if (data?.signedUrl) {
      const a = document.createElement("a");
      a.href = data.signedUrl;
      a.download = fileName;
      a.target = "_blank";
      a.click();
    }
  };

  const handleApprove = () => {
    if (!expenseId) return;
    approveExpense.mutate({ id: expenseId, comment: comment || undefined }, {
      onSuccess: () => setComment(""),
    });
  };

  const handleReject = () => {
    if (!expenseId || !rejectReason) return;
    rejectExpense.mutate({ id: expenseId, reason: rejectReason }, {
      onSuccess: () => {
        setRejectReason("");
        setShowReject(false);
      },
    });
  };

  if (!expenseId) return null;

  return (
    <Dialog open={!!expenseId} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Expense Claim Details</DialogTitle>
        </DialogHeader>

        {isLoading ? (
          <div className="flex items-center justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>
        ) : expense ? (
          <div className="space-y-4">
            {/* Header info */}
            <div className="space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-semibold text-lg">{expense.title}</h3>
                  <p className="text-sm text-muted-foreground">{expense.employees?.name}</p>
                </div>
                <Badge variant="secondary" className={STATUS_COLORS[expense.status] || ""}>
                  {expense.status.replace("_", " ")}
                </Badge>
              </div>

              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <span className="text-muted-foreground">Type:</span>{" "}
                  <span className="font-medium">{TYPE_LABELS[expense.expense_type] || expense.expense_type}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Amount:</span>{" "}
                  <span className="font-mono font-semibold text-primary">${Number(expense.amount).toLocaleString()}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Date:</span>{" "}
                  <span>{new Date(expense.expense_date).toLocaleDateString()}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Department:</span>{" "}
                  <span>{expense.employees?.departments?.name || "—"}</span>
                </div>
              </div>

              {expense.description && (
                <div className="text-sm">
                  <span className="text-muted-foreground">Description:</span>
                  <p className="mt-1">{expense.description}</p>
                </div>
              )}
            </div>

            <Separator />

            {/* Approval Timeline */}
            <div className="space-y-2">
              <h4 className="text-sm font-medium">Approval History</h4>
              <div className="space-y-2 text-sm">
                <div className="flex items-center gap-2">
                  <div className={`w-2 h-2 rounded-full ${expense.status !== "rejected" ? "bg-blue-500" : "bg-muted"}`} />
                  <span>Submitted on {new Date(expense.created_at).toLocaleDateString()}</span>
                </div>
                {expense.manager_approved_at && (
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-yellow-500" />
                    <span>Manager approved on {new Date(expense.manager_approved_at).toLocaleDateString()}</span>
                    {expense.manager_comment && <span className="text-muted-foreground">— {expense.manager_comment}</span>}
                  </div>
                )}
                {expense.hr_approved_at && (
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-green-500" />
                    <span>HR approved on {new Date(expense.hr_approved_at).toLocaleDateString()}</span>
                    {expense.hr_comment && <span className="text-muted-foreground">— {expense.hr_comment}</span>}
                  </div>
                )}
                {expense.finance_approved_at && (
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-emerald-500" />
                    <span>Reimbursed on {new Date(expense.finance_approved_at).toLocaleDateString()}</span>
                  </div>
                )}
                {expense.rejected_at && (
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-red-500" />
                    <span>Rejected on {new Date(expense.rejected_at).toLocaleDateString()}</span>
                    {expense.rejection_reason && <span className="text-muted-foreground">— {expense.rejection_reason}</span>}
                  </div>
                )}
              </div>
            </div>

            <Separator />

            {/* Receipts */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-medium">Receipts ({expense.expense_receipts?.length || 0})</h4>
                {expense.status === "submitted" && (
                  <>
                    <input ref={fileInputRef} type="file" accept="image/*,.pdf" className="hidden" onChange={handleUploadReceipt} />
                    <Button size="sm" variant="outline" className="gap-1" onClick={() => fileInputRef.current?.click()} disabled={uploading}>
                      {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                      Upload
                    </Button>
                  </>
                )}
              </div>
              {expense.expense_receipts && expense.expense_receipts.length > 0 ? (
                <div className="space-y-1">
                  {expense.expense_receipts.map((r) => (
                    <div key={r.id} className="flex items-center justify-between p-2 rounded-md bg-muted/50 text-sm">
                      <div className="flex items-center gap-2">
                        <FileText className="w-4 h-4 text-muted-foreground" />
                        <span>{r.file_name}</span>
                        {r.file_size && <span className="text-xs text-muted-foreground">({r.file_size})</span>}
                      </div>
                      <Button size="sm" variant="ghost" onClick={() => handleDownloadReceipt(r.file_path, r.file_name)}>
                        <Download className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">No receipts uploaded</p>
              )}
            </div>

            {/* Approval Actions */}
            {isManagerOrAbove && (expense.status === "submitted" || expense.status === "under_review") && (
              <>
                <Separator />
                <div className="space-y-3">
                  <h4 className="text-sm font-medium">Take Action</h4>
                  {!showReject ? (
                    <>
                      <div className="space-y-1.5">
                        <Label>Comment (optional)</Label>
                        <Textarea placeholder="Add a comment..." value={comment} onChange={(e) => setComment(e.target.value)} rows={2} />
                      </div>
                      <div className="flex gap-2">
                        <Button className="gap-1 flex-1" onClick={handleApprove} disabled={approveExpense.isPending}>
                          <Check className="w-4 h-4" />
                          {approveExpense.isPending ? "Approving..." : "Approve"}
                        </Button>
                        <Button variant="destructive" className="gap-1" onClick={() => setShowReject(true)}>
                          <X className="w-4 h-4" /> Reject
                        </Button>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="space-y-1.5">
                        <Label>Rejection Reason *</Label>
                        <Textarea placeholder="Why is this being rejected?" value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} rows={2} />
                      </div>
                      <div className="flex gap-2">
                        <Button variant="outline" onClick={() => setShowReject(false)}>Cancel</Button>
                        <Button variant="destructive" onClick={handleReject} disabled={!rejectReason || rejectExpense.isPending}>
                          {rejectExpense.isPending ? "Rejecting..." : "Confirm Reject"}
                        </Button>
                      </div>
                    </>
                  )}
                </div>
              </>
            )}

            {/* Reimburse Action */}
            {canManage && expense.status === "approved" && (
              <>
                <Separator />
                <Button className="w-full gap-2" onClick={() => reimburseExpense.mutate(expenseId)} disabled={reimburseExpense.isPending}>
                  <Banknote className="w-4 h-4" />
                  {reimburseExpense.isPending ? "Processing..." : "Reimburse & Add to Payroll"}
                </Button>
              </>
            )}
          </div>
        ) : (
          <p className="text-muted-foreground py-4">Expense not found</p>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
