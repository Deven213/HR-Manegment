import { supabase } from "@/integrations/supabase/client";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;

async function callTimesheets(method: string, params?: Record<string, string>, body?: unknown) {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error("Not authenticated");

  const url = new URL(`${SUPABASE_URL}/functions/v1/timesheets`);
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
  return data;
}

export const timesheetService = {
  getAll: (params?: { page?: number; pageSize?: number; search?: string; status?: string; month?: string }) => {
    const p: Record<string, string> = {};
    if (params?.page) p.page = String(params.page);
    if (params?.pageSize) p.page_size = String(params.pageSize);
    if (params?.search) p.search = params.search;
    if (params?.status) p.status = params.status;
    if (params?.month) p.month = params.month;
    return callTimesheets("GET", p);
  },

  getEntries: (timesheetId: string) =>
    callTimesheets("GET", { action: "entries", id: timesheetId }),

  getSummary: () =>
    callTimesheets("GET", { action: "summary" }),

  addEntry: (entry: {
    date: string;
    project_id?: string;
    task_description: string;
    hours_worked: number;
    work_type?: string;
    comments?: string;
    month?: string;
  }) => callTimesheets("POST", { action: "add-entry" }, entry),

  updateEntry: (id: string, data: Record<string, unknown>) =>
    callTimesheets("PUT", { id }, data),

  deleteEntry: (id: string) =>
    callTimesheets("DELETE", { id }),

  submit: (timesheet_id: string) =>
    callTimesheets("POST", { action: "submit" }, { timesheet_id }),

  review: (timesheet_id: string, decision: "approve" | "reject", comment?: string) =>
    callTimesheets("POST", { action: "review" }, { timesheet_id, decision, comment }),
};
