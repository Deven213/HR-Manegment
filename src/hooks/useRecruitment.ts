import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { recruitmentService } from "@/services/recruitmentService";

export function useRecruitmentDashboard() {
  return useQuery({
    queryKey: ["recruitment_dashboard"],
    queryFn: () => recruitmentService.getDashboard(),
  });
}

export function useJobOpenings(params?: Record<string, string>) {
  return useQuery({
    queryKey: ["job_openings", params],
    queryFn: () => recruitmentService.getJobOpenings(params),
  });
}

export function useCandidates(params?: Record<string, string>) {
  return useQuery({
    queryKey: ["candidates", params],
    queryFn: () => recruitmentService.getCandidates(params),
  });
}

export function useApplications(params?: Record<string, string>) {
  return useQuery({
    queryKey: ["job_applications", params],
    queryFn: () => recruitmentService.getApplications(params),
  });
}

export function useInterviews(params?: Record<string, string>) {
  return useQuery({
    queryKey: ["interviews", params],
    queryFn: () => recruitmentService.getInterviews(params),
  });
}

export function useInterviewQuestions(jobId: string | null) {
  return useQuery({
    queryKey: ["interview_questions", jobId],
    queryFn: () => recruitmentService.getQuestions(jobId!),
    enabled: !!jobId,
  });
}

export function useCreateJobOpening() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: any) => recruitmentService.createJobOpening(body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["job_openings"] });
      qc.invalidateQueries({ queryKey: ["recruitment_dashboard"] });
    },
  });
}

export function useUpdateJobOpening() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: any }) => recruitmentService.updateJobOpening(id, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["job_openings"] });
      qc.invalidateQueries({ queryKey: ["recruitment_dashboard"] });
    },
  });
}

export function useDeleteJobOpening() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => recruitmentService.deleteJobOpening(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["job_openings"] });
      qc.invalidateQueries({ queryKey: ["recruitment_dashboard"] });
    },
  });
}

export function useCreateCandidate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: any) => recruitmentService.createCandidate(body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["candidates"] });
      qc.invalidateQueries({ queryKey: ["recruitment_dashboard"] });
    },
  });
}

export function useCreateApplication() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: any) => recruitmentService.createApplication(body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["job_applications"] });
      qc.invalidateQueries({ queryKey: ["recruitment_dashboard"] });
    },
  });
}

export function useUpdateApplication() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: any }) => recruitmentService.updateApplication(id, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["job_applications"] });
      qc.invalidateQueries({ queryKey: ["recruitment_dashboard"] });
    },
  });
}

export function useCreateInterview() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: any) => recruitmentService.createInterview(body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["interviews"] });
      qc.invalidateQueries({ queryKey: ["job_applications"] });
      qc.invalidateQueries({ queryKey: ["recruitment_dashboard"] });
    },
  });
}

export function useUpdateInterview() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: any }) => recruitmentService.updateInterview(id, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["interviews"] });
      qc.invalidateQueries({ queryKey: ["recruitment_dashboard"] });
    },
  });
}

export function useGenerateQuestions() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (jobOpeningId: string) => recruitmentService.generateQuestions(jobOpeningId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["interview_questions"] });
    },
  });
}

export function useDeleteQuestion() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => recruitmentService.deleteQuestion(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["interview_questions"] });
    },
  });
}
