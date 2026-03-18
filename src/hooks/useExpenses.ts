import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { expenseService } from "@/services/expenseService";
import { useToast } from "@/hooks/use-toast";

export function useExpenses(params?: Record<string, string>) {
  return useQuery({
    queryKey: ["expenses", params],
    queryFn: () => expenseService.list(params),
  });
}

export function useExpense(id: string | null) {
  return useQuery({
    queryKey: ["expense", id],
    queryFn: () => expenseService.get(id!),
    enabled: !!id,
  });
}

export function useExpenseSummary(params?: Record<string, string>) {
  return useQuery({
    queryKey: ["expense-summary", params],
    queryFn: () => expenseService.getSummary(params),
  });
}

export function useExpenseMutations() {
  const qc = useQueryClient();
  const { toast } = useToast();

  const createExpense = useMutation({
    mutationFn: expenseService.create,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["expenses"] });
      qc.invalidateQueries({ queryKey: ["expense-summary"] });
      toast({ title: "Expense claim submitted successfully" });
    },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const updateExpense = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => expenseService.update(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["expenses"] });
      toast({ title: "Expense updated" });
    },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const deleteExpense = useMutation({
    mutationFn: expenseService.delete,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["expenses"] });
      qc.invalidateQueries({ queryKey: ["expense-summary"] });
      toast({ title: "Expense deleted" });
    },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const approveExpense = useMutation({
    mutationFn: ({ id, comment }: { id: string; comment?: string }) => expenseService.approve(id, comment),
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ["expenses"] });
      qc.invalidateQueries({ queryKey: ["expense-summary"] });
      toast({ title: `Expense ${data.status === "approved" ? "approved" : "forwarded to HR"}` });
    },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const rejectExpense = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) => expenseService.reject(id, reason),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["expenses"] });
      qc.invalidateQueries({ queryKey: ["expense-summary"] });
      toast({ title: "Expense rejected" });
    },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const reimburseExpense = useMutation({
    mutationFn: expenseService.reimburse,
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ["expenses"] });
      qc.invalidateQueries({ queryKey: ["expense-summary"] });
      qc.invalidateQueries({ queryKey: ["payroll-records"] });
      toast({ title: data.payroll_record_id ? "Expense reimbursed and added to payroll" : "Expense marked as reimbursed" });
    },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const uploadReceipt = useMutation({
    mutationFn: ({ expenseId, ...body }: { expenseId: string; file_name: string; file_path: string; file_size?: string; file_type?: string }) =>
      expenseService.uploadReceipt(expenseId, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["expense"] });
      toast({ title: "Receipt uploaded" });
    },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  return { createExpense, updateExpense, deleteExpense, approveExpense, rejectExpense, reimburseExpense, uploadReceipt };
}
