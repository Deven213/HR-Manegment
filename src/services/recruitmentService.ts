import { supabase } from "@/integrations/supabase/client";

const PROJECT_ID = import.meta.env.VITE_SUPABASE_PROJECT_ID;

async function callRecruitment<T>(
  method: string,
  action: string,
  params?: Record<string, string>,
  body?: unknown
): Promise<T> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error("Not authenticated");

  const url = new URL(`https://${PROJECT_ID}.supabase.co/functions/v1/recruitment`);
  url.searchParams.set("action", action);
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      if (v) url.searchParams.set(k, v);
    }
  }

  const res = await fetch(url.toString(), {
    method,
    headers: {
      Authorization: `Bearer ${session.access_token}`,
      "Content-Type": "application/json",
      apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data as T;
}

export const recruitmentService = {
  // Job Openings
  getJobOpenings: (params?: Record<string, string>) =>
    callRecruitment<{ data: any[]; total: number }>("GET", "job-openings", params),
  getJobOpening: (id: string) =>
    callRecruitment<any>("GET", "job-openings", { id }),
  createJobOpening: (body: any) =>
    callRecruitment<any>("POST", "job-openings", undefined, body),
  updateJobOpening: (id: string, body: any) =>
    callRecruitment<any>("PUT", "job-openings", { id }, body),
  deleteJobOpening: (id: string) =>
    callRecruitment<{ success: boolean }>("DELETE", "job-openings", { id }),

  // Candidates
  getCandidates: (params?: Record<string, string>) =>
    callRecruitment<{ data: any[]; total: number }>("GET", "candidates", params),
  createCandidate: (body: any) =>
    callRecruitment<any>("POST", "candidates", undefined, body),
  updateCandidate: (id: string, body: any) =>
    callRecruitment<any>("PUT", "candidates", { id }, body),

  // Applications
  getApplications: (params?: Record<string, string>) =>
    callRecruitment<{ data: any[]; total: number }>("GET", "applications", params),
  createApplication: (body: any) =>
    callRecruitment<any>("POST", "applications", undefined, body),
  updateApplication: (id: string, body: any) =>
    callRecruitment<any>("PUT", "applications", { id }, body),

  // Interviews
  getInterviews: (params?: Record<string, string>) =>
    callRecruitment<{ data: any[]; total: number }>("GET", "interviews", params),
  createInterview: (body: any) =>
    callRecruitment<any>("POST", "interviews", undefined, body),
  updateInterview: (id: string, body: any) =>
    callRecruitment<any>("PUT", "interviews", { id }, body),

  // Questions
  getQuestions: (jobId: string) =>
    callRecruitment<any[]>("GET", "questions", { job_id: jobId }),
  createQuestion: (body: any) =>
    callRecruitment<any>("POST", "questions", undefined, body),
  deleteQuestion: (id: string) =>
    callRecruitment<{ success: boolean }>("DELETE", "questions", { id }),
  generateQuestions: (jobOpeningId: string) =>
    callRecruitment<any[]>("POST", "generate-questions", undefined, { job_opening_id: jobOpeningId }),

  // Dashboard
  getDashboard: () =>
    callRecruitment<any>("GET", "dashboard"),

  // Resume upload helper
  getResumeUploadPath: (candidateId: string, fileName: string) =>
    callRecruitment<{ path: string; bucket: string }>("POST", "resume-upload", undefined, { candidate_id: candidateId, file_name: fileName }),
};
