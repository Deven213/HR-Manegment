import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { lmsService } from "@/services/lmsService";
import { useToast } from "@/hooks/use-toast";

export function useLMSDashboard() {
  return useQuery({ queryKey: ["lms-dashboard"], queryFn: () => lmsService.getDashboard() });
}

export function useCourses(params?: Record<string, string>) {
  return useQuery({ queryKey: ["lms-courses", params], queryFn: () => lmsService.getCourses(params) });
}

export function useCourse(id: string | null) {
  return useQuery({
    queryKey: ["lms-course", id],
    queryFn: () => lmsService.getCourse(id!),
    enabled: !!id,
  });
}

export function useAssignments(params?: Record<string, string>) {
  return useQuery({ queryKey: ["lms-assignments", params], queryFn: () => lmsService.getAssignments(params) });
}

export function useCertificates(params?: Record<string, string>) {
  return useQuery({ queryKey: ["lms-certificates", params], queryFn: () => lmsService.getCertificates(params) });
}

export function useSkills(params?: Record<string, string>) {
  return useQuery({ queryKey: ["lms-skills", params], queryFn: () => lmsService.getSkills(params) });
}

export function useCourseProgress(courseId: string | null, employeeId?: string) {
  return useQuery({
    queryKey: ["lms-progress", courseId, employeeId],
    queryFn: () => lmsService.getProgress(courseId!, employeeId),
    enabled: !!courseId,
  });
}

export function useCourseMutations() {
  const qc = useQueryClient();
  const { toast } = useToast();

  const createCourse = useMutation({
    mutationFn: lmsService.createCourse,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["lms-courses"] });
      toast({ title: "Course created successfully" });
    },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const updateCourse = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => lmsService.updateCourse(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["lms-courses"] });
      qc.invalidateQueries({ queryKey: ["lms-course"] });
      toast({ title: "Course updated successfully" });
    },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const deleteCourse = useMutation({
    mutationFn: lmsService.deleteCourse,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["lms-courses"] });
      toast({ title: "Course deleted" });
    },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  return { createCourse, updateCourse, deleteCourse };
}

export function useModuleMutations() {
  const qc = useQueryClient();
  const { toast } = useToast();

  const createModule = useMutation({
    mutationFn: lmsService.createModule,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["lms-course"] });
      toast({ title: "Module added" });
    },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const deleteModule = useMutation({
    mutationFn: lmsService.deleteModule,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["lms-course"] });
      toast({ title: "Module deleted" });
    },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  return { createModule, deleteModule };
}

export function useLessonMutations() {
  const qc = useQueryClient();
  const { toast } = useToast();

  const createLesson = useMutation({
    mutationFn: lmsService.createLesson,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["lms-course"] });
      toast({ title: "Lesson added" });
    },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const deleteLesson = useMutation({
    mutationFn: lmsService.deleteLesson,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["lms-course"] });
      toast({ title: "Lesson deleted" });
    },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  return { createLesson, deleteLesson };
}

export function useAssignmentMutations() {
  const qc = useQueryClient();
  const { toast } = useToast();

  const createAssignment = useMutation({
    mutationFn: lmsService.createAssignment,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["lms-assignments"] });
      qc.invalidateQueries({ queryKey: ["lms-dashboard"] });
      toast({ title: "Course assigned successfully" });
    },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const deleteAssignment = useMutation({
    mutationFn: lmsService.deleteAssignment,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["lms-assignments"] });
      toast({ title: "Assignment removed" });
    },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  return { createAssignment, deleteAssignment };
}

export function useProgressMutation() {
  const qc = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: ({ lessonId, status }: { lessonId: string; status: string }) =>
      lmsService.updateProgress(lessonId, status),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["lms-progress"] });
      qc.invalidateQueries({ queryKey: ["lms-assignments"] });
      qc.invalidateQueries({ queryKey: ["lms-certificates"] });
      qc.invalidateQueries({ queryKey: ["lms-skills"] });
      qc.invalidateQueries({ queryKey: ["lms-dashboard"] });
    },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });
}
