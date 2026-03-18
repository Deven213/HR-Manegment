import { createApiService } from "./apiClient";
import { supabase } from "@/integrations/supabase/client";

const PROJECT_ID = import.meta.env.VITE_SUPABASE_PROJECT_ID;

export interface CompanyEvent {
  id: string;
  title: string;
  description: string | null;
  event_type: string;
  event_date: string;
  event_time: string | null;
  participants_type: string;
  department_ids: string[];
  created_by: string;
  is_welcome_event: boolean;
  welcome_employee_id: string | null;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface EventGreeting {
  id: string;
  event_id: string;
  user_id: string;
  author_name: string | null;
  message: string;
  created_at: string;
}

export const eventService = {
  ...createApiService<CompanyEvent>("company-events"),

  async getGreetings(eventId: string): Promise<EventGreeting[]> {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) throw new Error("Not authenticated");

    const res = await fetch(
      `https://${PROJECT_ID}.supabase.co/functions/v1/company-events?action=greetings&id=${eventId}`,
      {
        headers: {
          Authorization: `Bearer ${session.access_token}`,
          "Content-Type": "application/json",
          apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
        },
      }
    );
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    return data.data;
  },

  async postGreeting(eventId: string, message: string): Promise<EventGreeting> {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) throw new Error("Not authenticated");

    const res = await fetch(
      `https://${PROJECT_ID}.supabase.co/functions/v1/company-events?action=post_greeting`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
          "Content-Type": "application/json",
          apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
        },
        body: JSON.stringify({ event_id: eventId, message }),
      }
    );
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    return data;
  },

  async deleteGreeting(greetingId: string): Promise<void> {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) throw new Error("Not authenticated");

    const res = await fetch(
      `https://${PROJECT_ID}.supabase.co/functions/v1/company-events?action=delete_greeting&id=${greetingId}`,
      {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
          "Content-Type": "application/json",
          apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
        },
      }
    );
    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.error);
    }
  },
};
