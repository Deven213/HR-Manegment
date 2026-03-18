import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { timesheetService } from "@/services/timesheetService";

export function useTimesheets(params?: { page?: number; pageSize?: number; search?: string; status?: string; month?: string }) {
  return useQuery({
    queryKey: ["timesheets", params],
    queryFn: () => timesheetService.getAll(params),
  });
}

export function useTimesheetEntries(timesheetId: string | null) {
  return useQuery({
    queryKey: ["timesheet_entries", timesheetId],
    queryFn: () => timesheetService.getEntries(timesheetId!),
    enabled: !!timesheetId,
  });
}

export function useTimesheetSummary() {
  return useQuery({
    queryKey: ["timesheet_summary"],
    queryFn: () => timesheetService.getSummary(),
  });
}

export function useAddTimesheetEntry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (entry: Parameters<typeof timesheetService.addEntry>[0]) =>
      timesheetService.addEntry(entry),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["timesheets"] });
      qc.invalidateQueries({ queryKey: ["timesheet_entries"] });
      qc.invalidateQueries({ queryKey: ["timesheet_summary"] });
    },
  });
}

export function useUpdateTimesheetEntry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Record<string, unknown> }) =>
      timesheetService.updateEntry(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["timesheets"] });
      qc.invalidateQueries({ queryKey: ["timesheet_entries"] });
      qc.invalidateQueries({ queryKey: ["timesheet_summary"] });
    },
  });
}

export function useDeleteTimesheetEntry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => timesheetService.deleteEntry(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["timesheets"] });
      qc.invalidateQueries({ queryKey: ["timesheet_entries"] });
      qc.invalidateQueries({ queryKey: ["timesheet_summary"] });
    },
  });
}

export function useSubmitTimesheet() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (timesheetId: string) => timesheetService.submit(timesheetId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["timesheets"] });
      qc.invalidateQueries({ queryKey: ["notifications"] });
    },
  });
}

export function useReviewTimesheet() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ timesheetId, decision, comment }: { timesheetId: string; decision: "approve" | "reject"; comment?: string }) =>
      timesheetService.review(timesheetId, decision, comment),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["timesheets"] });
      qc.invalidateQueries({ queryKey: ["notifications"] });
    },
  });
}
