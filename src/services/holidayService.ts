import { supabase } from "@/integrations/supabase/client";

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
  return `https://${PROJECT_ID}.supabase.co/functions/v1/holidays`;
}

export interface Holiday {
  id: string;
  name: string;
  date: string;
  holiday_type: string;
  description: string | null;
  applicable_location: string | null;
  applicable_department_id: string | null;
  year: number;
  is_active: boolean;
  created_by: string;
  created_at: string;
  updated_at: string;
  departments?: { name: string } | null;
}

export interface CreateHolidayForm {
  name: string;
  date: string;
  holiday_type: string;
  description?: string;
  applicable_location?: string;
  applicable_department_id?: string;
}

export const holidayService = {
  async getAll(year?: number) {
    const url = new URL(baseUrl());
    if (year) url.searchParams.set("year", String(year));
    url.searchParams.set("page_size", "200");
    const res = await fetch(url.toString(), { headers: await getHeaders() });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Failed to fetch holidays");
    return data as { data: Holiday[]; total: number };
  },

  async create(body: CreateHolidayForm) {
    const res = await fetch(baseUrl(), {
      method: "POST",
      headers: await getHeaders(),
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Failed to create holiday");
    return data as Holiday;
  },

  async createBulk(holidays: CreateHolidayForm[]) {
    const res = await fetch(baseUrl(), {
      method: "POST",
      headers: await getHeaders(),
      body: JSON.stringify(holidays),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Failed to create holidays");
    return data as Holiday[];
  },

  async update(id: string, body: Partial<CreateHolidayForm>) {
    const url = `${baseUrl()}?id=${id}`;
    const res = await fetch(url, {
      method: "PUT",
      headers: await getHeaders(),
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Failed to update holiday");
    return data as Holiday;
  },

  async remove(id: string) {
    const url = `${baseUrl()}?id=${id}`;
    const res = await fetch(url, {
      method: "DELETE",
      headers: await getHeaders(),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Failed to delete holiday");
    return data;
  },
};
