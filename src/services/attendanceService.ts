import { supabase } from "@/integrations/supabase/client";
import type { PaginatedResponse, PaginationParams } from "./apiClient";

const PROJECT_ID = import.meta.env.VITE_SUPABASE_PROJECT_ID;

async function getHeaders() {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error("Not authenticated");
  return {
    Authorization: `Bearer ${session.access_token}`,
    "Content-Type": "application/json",
    apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
  };
}

function baseUrl() {
  return `https://${PROJECT_ID}.supabase.co/functions/v1/attendance`;
}

export interface AttendanceRecord {
  id: string;
  employee_id: string;
  date: string;
  check_in_time: string;
  check_out_time: string | null;
  total_working_hours: number;
  status: string;
  leave_deducted: boolean;
  created_at: string;
  updated_at: string;
  employees?: { name: string; department_id?: string; departments?: { name: string } | null } | null;
}

export const attendanceService = {
  async getAll(pagination?: PaginationParams): Promise<PaginatedResponse<AttendanceRecord>> {
    const url = new URL(baseUrl());
    if (pagination?.page) url.searchParams.set("page", String(pagination.page));
    if (pagination?.pageSize) url.searchParams.set("page_size", String(pagination.pageSize));
    if (pagination?.search) url.searchParams.set("search", pagination.search);
    if (pagination?.filters) {
      for (const [k, v] of Object.entries(pagination.filters)) {
        if (v) url.searchParams.set(k, v);
      }
    }
    const res = await fetch(url.toString(), { headers: await getHeaders() });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Failed to fetch attendance");
    return data;
  },

  async checkIn(): Promise<AttendanceRecord> {
    const url = `${baseUrl()}?action=check-in`;
    const res = await fetch(url, { method: "POST", headers: await getHeaders() });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Failed to check in");
    return data;
  },

  async checkOut(): Promise<AttendanceRecord> {
    const url = `${baseUrl()}?action=check-out`;
    const res = await fetch(url, { method: "POST", headers: await getHeaders() });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Failed to check out");
    return data;
  },
};
