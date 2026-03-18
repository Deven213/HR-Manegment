import { supabase } from "@/integrations/supabase/client";

const PROJECT_ID = import.meta.env.VITE_SUPABASE_PROJECT_ID;

async function callReferrals<T>(
  method: string,
  action: string,
  params?: Record<string, string>,
  body?: unknown
): Promise<T> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error("Not authenticated");

  const url = new URL(`https://${PROJECT_ID}.supabase.co/functions/v1/referrals`);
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

export const referralService = {
  getReferrals: (params?: Record<string, string>) =>
    callReferrals<{ data: any[]; total: number }>("GET", "referrals", params),
  createReferral: (body: any) =>
    callReferrals<any>("POST", "referrals", undefined, body),
  updateReferral: (id: string, body: any) =>
    callReferrals<any>("PUT", "referrals", { id }, body),

  getRewards: (params?: Record<string, string>) =>
    callReferrals<{ data: any[]; total: number }>("GET", "rewards", params),
  updateReward: (id: string, body: any) =>
    callReferrals<any>("PUT", "rewards", { id }, body),

  getDashboard: () =>
    callReferrals<any>("GET", "dashboard"),

  getResumeUploadPath: (fileName: string) =>
    callReferrals<{ path: string; bucket: string }>("POST", "resume-upload", undefined, { file_name: fileName }),
};
