import { supabase } from "@/integrations/supabase/client";

const PROJECT_ID = import.meta.env.VITE_SUPABASE_PROJECT_ID;

async function callPerformance<T>(
  method: string,
  params?: Record<string, string>,
  body?: unknown
): Promise<T> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error("Not authenticated");

  const url = new URL(`https://${PROJECT_ID}.supabase.co/functions/v1/performance`);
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

export interface EmployeePerformance {
  employee: {
    id: string;
    name: string;
    employee_id: string;
    departments?: { name: string } | null;
    avatar_url?: string | null;
  };
  goals: any[];
  goalProgress: number;
  taskRate: number;
  attendanceRate: number;
  overallScore: number;
  totalTasks: number;
  doneTasks: number;
  totalGoals: number;
  completedGoals: number;
  summary: any | null;
}

export const performanceService = {
  getDashboard: (year?: number) =>
    callPerformance<EmployeePerformance[]>("GET", {
      action: "dashboard",
      year: String(year || new Date().getFullYear()),
    }),

  getGoals: (employeeId?: string, year?: number) =>
    callPerformance<{ data: any[]; total: number }>("GET", {
      ...(employeeId ? { employee_id: employeeId } : {}),
      year: String(year || new Date().getFullYear()),
    }),

  createGoal: (goal: any) =>
    callPerformance<any>("POST", {}, goal),

  updateGoal: (id: string, updates: any) =>
    callPerformance<any>("PUT", { id }, updates),

  deleteGoal: (id: string) =>
    callPerformance<{ success: boolean }>("DELETE", { id }),

  calculatePerformance: (year?: number) =>
    callPerformance<{ message: string; count: number }>("POST", {
      action: "calculate",
      year: String(year || new Date().getFullYear()),
    }),

  getAppraisalReport: (year?: number) =>
    callPerformance<any[]>("GET", {
      action: "appraisal-report",
      year: String(year || new Date().getFullYear()),
    }),
};
