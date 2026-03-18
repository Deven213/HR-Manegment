import { supabase } from "@/integrations/supabase/client";
import type { LeaveRequest, CreateLeaveForm } from "@/types";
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
  return `https://${PROJECT_ID}.supabase.co/functions/v1/leaves`;
}

export const leaveService = {
  async getAll(pagination?: PaginationParams): Promise<PaginatedResponse<LeaveRequest>> {
    const url = new URL(baseUrl());
    if (pagination?.page) url.searchParams.set("page", String(pagination.page));
    if (pagination?.pageSize) url.searchParams.set("page_size", String(pagination.pageSize));
    if (pagination?.search) url.searchParams.set("search", pagination.search);
    if (pagination?.filters) {
      for (const [k, v] of Object.entries(pagination.filters)) {
        url.searchParams.set(k, v);
      }
    }
    const res = await fetch(url.toString(), { headers: await getHeaders() });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Failed to fetch leaves");
    return data as PaginatedResponse<LeaveRequest>;
  },

  async getById(id: string): Promise<LeaveRequest> {
    const url = `${baseUrl()}?id=${id}`;
    const res = await fetch(url, { headers: await getHeaders() });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Failed to fetch leave");
    return data;
  },

  async create(body: CreateLeaveForm): Promise<LeaveRequest> {
    const res = await fetch(baseUrl(), {
      method: "POST",
      headers: await getHeaders(),
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Failed to create leave");
    return data;
  },

  async update(id: string, body: Partial<LeaveRequest>): Promise<LeaveRequest> {
    const url = `${baseUrl()}?id=${id}`;
    const res = await fetch(url, {
      method: "PUT",
      headers: await getHeaders(),
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Failed to update leave");
    return data;
  },

  async performAction(id: string, action: "approve" | "reject" | "clarification", comment?: string): Promise<LeaveRequest> {
    const url = `${baseUrl()}?id=${id}&action=${action}`;
    const res = await fetch(url, {
      method: "POST",
      headers: await getHeaders(),
      body: JSON.stringify({ comment }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || `Failed to ${action}`);
    return data;
  },

  async remove(id: string): Promise<{ success: boolean }> {
    const url = `${baseUrl()}?id=${id}`;
    const res = await fetch(url, {
      method: "DELETE",
      headers: await getHeaders(),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Failed to delete leave");
    return data;
  },
};
