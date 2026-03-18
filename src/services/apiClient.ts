import { supabase } from "@/integrations/supabase/client";

const PROJECT_ID = import.meta.env.VITE_SUPABASE_PROJECT_ID;

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
}

export interface PaginationParams {
  page?: number;
  pageSize?: number;
  search?: string;
  filters?: Record<string, string>;
}

async function callFunction<T>(
  functionName: string,
  method: string,
  id?: string,
  body?: unknown,
  params?: Record<string, string>
): Promise<T> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error("Not authenticated");

  const url = new URL(`https://${PROJECT_ID}.supabase.co/functions/v1/${functionName}`);
  if (id) url.searchParams.set("id", id);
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

export function createApiService<T>(functionName: string) {
  return {
    getAll: (pagination?: PaginationParams) => {
      const params: Record<string, string> = {};
      if (pagination?.page) params.page = String(pagination.page);
      if (pagination?.pageSize) params.page_size = String(pagination.pageSize);
      if (pagination?.search) params.search = pagination.search;
      if (pagination?.filters) {
        for (const [k, v] of Object.entries(pagination.filters)) {
          params[k] = v;
        }
      }
      return callFunction<PaginatedResponse<T>>(functionName, "GET", undefined, undefined, params);
    },
    getById: (id: string) => callFunction<T>(functionName, "GET", id),
    create: (body: Partial<T>) => callFunction<T>(functionName, "POST", undefined, body),
    update: (id: string, body: Partial<T>) => callFunction<T>(functionName, "PUT", id, body),
    remove: (id: string) => callFunction<{ success: boolean }>(functionName, "DELETE", id),
  };
}
