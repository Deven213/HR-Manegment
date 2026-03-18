import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { holidayService, type Holiday, type CreateHolidayForm } from "@/services/holidayService";

export function useHolidays(year?: number) {
  return useQuery({
    queryKey: ["holidays", year],
    queryFn: async () => {
      const res = await holidayService.getAll(year);
      return res.data;
    },
  });
}

export function useCreateHoliday() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (form: CreateHolidayForm) => holidayService.create(form),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["holidays"] }),
  });
}

export function useCreateBulkHolidays() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (holidays: CreateHolidayForm[]) => holidayService.createBulk(holidays),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["holidays"] }),
  });
}

export function useUpdateHoliday() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<CreateHolidayForm> }) => holidayService.update(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["holidays"] }),
  });
}

export function useDeleteHoliday() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => holidayService.remove(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["holidays"] }),
  });
}

export type { Holiday, CreateHolidayForm };
